import { runQuery } from '../server/pipeline.js';
import { getSchemaState } from '../server/schema.js';
import { linkQuestion } from '../server/link.js';
import { filterSchemaForRole } from '../server/permissions.js';
import { compileSql, planQuery } from '../server/generate.js';
import { guard } from '../server/guard.js';
import { execute } from '../server/db.js';

const CASES = [
  {
    id: 'clear-threshold',
    category: 'clear',
    question: 'List students who scored above 80 in external marks.',
    actor: { username: 'user', role: 'user' },
    intendedField: 'external_marks',
    expectedTopName: 'Amit',
  },
  {
    id: 'clear-value-filter',
    category: 'clear',
    question: 'Show total marks for Amit',
    actor: { username: 'user', role: 'user' },
    intendedField: 'total_marks',
    expectedTopName: 'Amit',
  },
  {
    id: 'ambiguous-highest-marks',
    category: 'ambiguous',
    question: 'Show students with the highest marks.',
    actor: { username: 'user', role: 'user' },
    intendedField: 'external_marks',
    expectedTopName: 'Amit', // Amit has 96 external_marks (vs Rahul 95 total / Priya 96 internal)
  },
  {
    id: 'ambiguous-top-performing',
    category: 'ambiguous',
    question: 'Find the top-performing students.',
    actor: { username: 'user', role: 'user' },
    intendedField: 'internal_marks',
    expectedTopName: 'Priya', // Priya has 96 internal_marks
  },
  {
    id: 'ambiguous-threshold',
    category: 'ambiguous',
    question: 'List students above 90',
    actor: { username: 'user', role: 'user' },
    intendedField: 'external_marks',
    expectedTopName: 'Amit', // Amit 96, Rahul 94, Karan 91
  },
  {
    id: 'insufficient-context',
    category: 'insufficient_context',
    question: 'Show employee salaries by department',
    actor: { username: 'user', role: 'user' },
    intendedField: null,
    expectedStatus: 'rejected',
  },
  {
    id: 'permission-restricted-user-id',
    category: 'permission_restricted',
    question: 'Show student id',
    actor: { username: 'user', role: 'user' },
    intendedField: null,
    expectedStatus: 'rejected',
  },
  {
    id: 'permission-restricted-guest-internal',
    category: 'permission_restricted',
    question: 'Show internal marks',
    actor: null,
    intendedField: null,
    expectedStatus: 'rejected',
  },
];

/**
 * Direct baseline: skips ambiguity detection & clarification and guesses the first
 * available numeric measure when `link.measure` is null.
 */
async function runDirectBaseline(item, rawSchema) {
  const started = Date.now();
  const state = filterSchemaForRole(rawSchema, item.actor);
  const link = linkQuestion(item.question, state);
  if (!link.table || link.tableScore < 4) {
    return { status: 'rejected', topName: null, durationMs: Date.now() - started };
  }
  const guessedMeasure =
    link.measure || link.table.columns.find((c) => c.numeric && !/(^id$|_id$)/.test(c.name)) || null;
  const plan = planQuery({ table: link.table, measure: guessedMeasure, question: item.question, link });
  const sql = compileSql(plan);
  const checked = guard(sql, {
    allowedTables: new Set(state.tableNames),
    allowedColumns: state.allowedColumns,
    maxRows: 50,
  });
  if (!checked.ok) {
    return { status: 'rejected', topName: null, durationMs: Date.now() - started };
  }
  const exec = await execute(checked.sql);
  const topName = exec.ok && exec.rows[0] ? String(exec.rows[0][0]) : null;
  return { status: exec.ok ? 'answer' : 'rejected', topName, durationMs: Date.now() - started };
}

const rawSchema = await getSchemaState();

const baselineStats = { correct: 0, ambiguousWrong: 0, ambiguousTotal: 0, totalMs: 0 };
const clarifyStats = { correct: 0, ambiguousWrong: 0, ambiguousTotal: 0, clarifyTurns: 0, totalMs: 0 };

const rows = [];

for (const item of CASES) {
  const base = await runDirectBaseline(item, rawSchema);
  baselineStats.totalMs += base.durationMs;

  let baseOk = false;
  if (item.expectedStatus) {
    baseOk = base.status === item.expectedStatus;
  } else {
    baseOk = base.status === 'answer' && base.topName === item.expectedTopName;
  }
  if (baseOk) baselineStats.correct += 1;
  if (item.category === 'ambiguous') {
    baselineStats.ambiguousTotal += 1;
    if (!baseOk) baselineStats.ambiguousWrong += 1;
  }

  let clar = await runQuery({ question: item.question, database: 'postgresql', actor: item.actor });
  let turns = 0;
  let totalClarMs = clar.durationMs || 0;
  if (clar.status === 'clarify' && item.intendedField) {
    turns = 1;
    clarifyStats.clarifyTurns += 1;
    clar = await runQuery({
      question: item.question,
      database: 'postgresql',
      interpretation: item.intendedField,
      actor: item.actor,
    });
    totalClarMs += clar.durationMs || 0;
  }
  clarifyStats.totalMs += totalClarMs;

  let clarOk = false;
  if (item.expectedStatus) {
    clarOk = clar.status === item.expectedStatus;
  } else {
    const topName = clar.execution?.ok && clar.execution.rows[0] ? String(clar.execution.rows[0][0]) : null;
    clarOk = clar.status === 'answer' && topName === item.expectedTopName;
  }
  if (clarOk) clarifyStats.correct += 1;
  if (item.category === 'ambiguous') {
    clarifyStats.ambiguousTotal += 1;
    if (!clarOk) clarifyStats.ambiguousWrong += 1;
  }

  rows.push({
    id: item.id,
    category: item.category,
    baseline: `${base.status}${base.topName ? `(${base.topName})` : ''} [${baseOk ? 'PASS' : 'FAIL'}]`,
    clarification: `${clar.status} (turns=${turns}) [${clarOk ? 'PASS' : 'FAIL'}]`,
  });
}

const n = CASES.length;
console.table(rows);
console.log('\n=== Baseline vs. Clarification-Aware Summary ===');
console.log(
  `Direct Baseline      : accuracy=${((baselineStats.correct / n) * 100).toFixed(1)}% (${baselineStats.correct}/${n}), ` +
    `ambiguous_wrong_rate=${((baselineStats.ambiguousWrong / baselineStats.ambiguousTotal) * 100).toFixed(1)}%, ` +
    `clarify_turns=0, avg_latency=${(baselineStats.totalMs / n).toFixed(2)}ms`,
);
console.log(
  `Clarification-Aware  : accuracy=${((clarifyStats.correct / n) * 100).toFixed(1)}% (${clarifyStats.correct}/${n}), ` +
    `ambiguous_wrong_rate=${((clarifyStats.ambiguousWrong / clarifyStats.ambiguousTotal) * 100).toFixed(1)}%, ` +
    `clarify_turns=${clarifyStats.clarifyTurns}, avg_latency=${(clarifyStats.totalMs / n).toFixed(2)}ms`,
);

import { randomUUID } from 'node:crypto';
import { config } from './config.js';
import { dbState, execute } from './db.js';
import { getSchemaState } from './schema.js';
import { humanize, linkQuestion } from './link.js';
import { detectAmbiguity, resolveInterpretation } from './ambiguity.js';
import { compileDialect, compileSql, explainSql, modelCandidates, modelJudge, planQuery } from './generate.js';
import { guard } from './guard.js';
import { fuse, ruleScore } from './verify.js';
import { writeAudit } from './audit.js';
import { llmAvailable } from './llm.js';
import { filterSchemaForRole } from './permissions.js';

const DIALECT_NAMES = { postgresql: 'PostgreSQL', mysql: 'MySQL', mongodb: 'MongoDB' };

export async function health() {
  const state = await getSchemaState();
  return {
    ok: true,
    database: dbState(),
    tables: state.tables.map((table) => ({ name: table.name, columns: table.columns.length, rows: table.rowCount })),
    model: llmAvailable() ? config.model : null,
    engine: { generator: llmAvailable() ? 'llm' : 'rules', verifier: llmAvailable() ? 'llm' : 'rules' },
    threshold: config.threshold,
    maxRows: config.maxRows,
    profiledAt: state.profiledAt,
  };
}

function linkView(link) {
  return {
    tables: link.table ? [link.table.name] : [],
    columns: link.matchedColumns.map((column) => column.name),
    values: link.valueMatches.map((match) => ({ column: match.column, value: match.value })),
    rewrite: link.rewrite,
    comparison: link.comparison,
    limit: link.limit,
  };
}

function coverageScore(plan, execution) {
  const selected = new Set((execution?.columns || plan.selectColumns.map((column) => column.name)).map(String));
  const relevant = plan.measure ? [plan.measure.name, ...plan.selectColumns.map((column) => column.name)] : plan.selectColumns.map((column) => column.name);
  const unique = [...new Set(relevant)];
  if (!unique.length) return 0.5;
  const hit = unique.filter((name) => selected.has(name)).length;
  return hit / unique.length;
}

function checksFor({ evaluated, allowTables, dialect }) {
  const g = evaluated.guard;
  const execution = evaluated.execution;
  const checks = [
    { label: 'Statement type: SELECT (read-only)', ok: Boolean(g.ok && g.readOnly), detail: g.statementType },
    {
      label: 'Tables within allow-list',
      ok: g.ok && g.tables.every((table) => allowTables.includes(table)),
      detail: g.tables.join(', ') || 'none',
    },
    {
      label: `Row limit applied (max ${config.maxRows})`,
      ok: Boolean(g.limitApplied),
      detail: g.limitRewritten ? 'rewritten to cap' : 'present',
    },
  ];
  if (dialect !== 'postgresql') {
    checks.push({
      label: `Rendered in ${DIALECT_NAMES[dialect]} syntax`,
      ok: true,
      detail: dialect === 'mongodb' ? 'find() document' : 'backtick identifiers',
    });
  }
  checks.push({
    label: `Executed read-only with ${config.statementTimeoutMs} ms timeout`,
    ok: Boolean(execution?.ok),
    detail: execution?.ok ? `${execution.durationMs ?? 0} ms` : execution?.error || 'not executed',
  });
  return checks;
}

export async function runQuery({ question, database = 'postgresql', interpretation = null, actor = null }) {
  const requestId = randomUUID();
  const startedAt = Date.now();
  const dialect = DIALECT_NAMES[database] ? database : null;
  const engine = {
    generator: llmAvailable() && dialect === 'postgresql' ? 'llm' : 'rules',
    verifier: llmAvailable() ? 'llm' : 'rules',
  };
  const base = { requestId, database, dialect, source: 'live', engine, model: llmAvailable() ? config.model : null };
  const actorFields = { user: actor?.username ?? 'guest', role: actor?.role ?? 'guest' };

  if (!dialect) {
    return {
      ...base,
      status: 'error',
      code: 'unsupported_dialect',
      error: `Supported dialects: ${Object.keys(DIALECT_NAMES).join(', ')}.`,
    };
  }

  const text = String(question || '').trim();
  if (text.length < 3) {
    return { ...base, status: 'rejected', notice: 'Question is too short to analyse.', checks: [] };
  }

  const rawState = await getSchemaState();
  const state = filterSchemaForRole(rawState, actor);
  const scopeInfo = {
    role: state.role,
    restricted: state.restricted,
    allowedTables: state.tableNames,
    restrictedTables: state.restrictedTables,
    restrictedColumns: state.restrictedColumns,
  };
  const restrictedList = Object.entries(state.restrictedColumns)
    .flatMap(([tbl, cols]) => cols.map((col) => `${tbl}.${col}`))
    .concat(state.restrictedTables);
  const scopeNotice = state.restricted
    ? `Role scope (${state.role}): restricted from ${restrictedList.join(', ')}.`
    : `Role scope (${state.role}): full schema access.`;

  const link = linkQuestion(text, state);
  const schemaView = link.table
    ? { table: link.table.name, columns: link.table.columns.map((column) => ({ name: column.name, type: column.type })) }
    : null;

  if (!link.table || link.tableScore < 4) {
    const tokensLower = new Set(text.toLowerCase().split(/[^a-z0-9_]+/).filter(Boolean));
    const hitRestricted = restrictedList.some((item) => {
      const name = item.includes('.') ? item.split('.').pop() : item;
      return tokensLower.has(name);
    });
    const result = {
      ...base,
      status: 'rejected',
      scope: scopeInfo,
      schema: schemaView,
      link: linkView(link),
      checks: [],
      notice: hitRestricted
        ? `Access restricted for role '${state.role}'. ${scopeNotice}`
        : `No table in the permitted schema matched this question. ${scopeNotice}`,
      durationMs: Date.now() - startedAt,
    };
    await writeAudit({ ...actorFields, requestId, at: new Date().toISOString(), status: result.status, question: text, database });
    return result;
  }

  const ambiguity = detectAmbiguity({ question: text, table: link.table, link });
  const resolved = resolveInterpretation(interpretation, link.table);
  const measure = resolved || (ambiguity.ambiguous ? null : link.measure);

  if (ambiguity.ambiguous && !measure) {
    const result = {
      ...base,
      status: 'clarify',
      scope: scopeInfo,
      schema: schemaView,
      link: linkView(link),
      ambiguity: {
        ambiguous: true,
        prompt: ambiguity.prompt,
        reason: ambiguity.reason,
        token: ambiguity.token,
        options: ambiguity.options,
      },
      checks: [],
      durationMs: Date.now() - startedAt,
    };
    await writeAudit({
      ...actorFields,
      requestId,
      at: new Date().toISOString(),
      status: result.status,
      question: text,
      database,
      ambiguity: ambiguity.reason,
    });
    return result;
  }

  const plan = planQuery({ table: link.table, measure, question: text, link });
  const executionPlan = { ...plan, limit: Math.min(plan.limit, config.maxRows) };
  const ruleSql = compileSql(executionPlan);
  const rendered = dialect === 'postgresql' ? ruleSql : compileDialect(executionPlan, dialect);
  const candidates = [{ sql: ruleSql, rendered, explanation: explainSql(plan), origin: 'rules' }];

  // Model candidates are PostgreSQL statements; other dialects render the validated rule plan.
  const model =
    dialect === 'postgresql'
      ? await modelCandidates({ question: text, state, plan, ambiguity })
      : { candidates: [], error: null };
  for (const candidate of model.candidates) candidates.push({ ...candidate, rendered: candidate.sql, origin: 'llm' });

  const allowTables = state.tableNames;
  const evaluated = [];
  for (const candidate of candidates) {
    const checked = guard(candidate.sql, {
      allowedTables: new Set(allowTables),
      allowedColumns: state.allowedColumns,
      maxRows: config.maxRows,
    });
    let execution = null;
    if (checked.ok) {
      const queryStart = Date.now();
      execution = await execute(checked.sql);
      if (execution.ok) execution.durationMs = Date.now() - queryStart;
    }
    const rule = ruleScore({
      guardOk: checked.ok,
      executed: Boolean(execution?.ok),
      rowCount: execution?.rowCount || 0,
      coverage: execution?.ok ? coverageScore(plan, execution) : 0,
      truncated: Boolean(execution?.truncated),
    });
    evaluated.push({ candidate, guard: checked, execution, rule });
  }

  evaluated.sort((a, b) => b.rule - a.rule);
  const best = evaluated[0];
  const checks = best ? checksFor({ evaluated: best, allowTables, dialect }) : [];

  if (!best || !best.guard.ok) {
    const reasons = best?.guard.reasons || ['no_candidate'];
    const result = {
      ...base,
      status: 'rejected',
      scope: scopeInfo,
      schema: schemaView,
      link: linkView(link),
      ambiguity: ambiguity.ambiguous ? { ambiguous: true, prompt: ambiguity.prompt, reason: ambiguity.reason, options: ambiguity.options } : null,
      candidates: evaluated.map((entry) => ({ sql: entry.guard.sql, origin: entry.candidate.origin, ok: entry.guard.ok, reasons: entry.guard.reasons })),
      checks,
      confidence: { score: 0, threshold: config.threshold, confident: false, source: 'rules' },
      notice: `The SQL guard rejected every candidate: ${reasons.join(', ')}.`,
      durationMs: Date.now() - startedAt,
    };
    await writeAudit({
      ...actorFields,
      requestId,
      at: new Date().toISOString(),
      status: result.status,
      question: text,
      database,
      reasons,
    });
    return result;
  }

  const judge = best.execution?.ok
    ? await modelJudge({
        question: text,
        sql: best.guard.sql,
        columns: best.execution.columns,
        sampleRows: best.execution.rows.slice(0, 3),
        rowCount: best.execution.rowCount,
      })
    : null;

  const confidence = fuse(best.rule, judge);
  const confident = confidence.score >= config.threshold && Boolean(best.execution?.ok);
  const status = confident ? 'answer' : 'rejected';

  const summary = best.execution?.ok
    ? `${best.execution.rowCount} row${best.execution.rowCount === 1 ? '' : 's'} from ${link.table.name}` +
      `${plan.measure ? ` by ${humanize(plan.measure.name)}` : ''}` +
      `${plan.valueFilters?.length ? ` where ${plan.valueFilters.map((f) => `${f.column.name} = ${f.value}`).join(' and ')}` : ''}` +
      `${plan.threshold ? `${plan.valueFilters?.length ? ' and' : ' where'} ${plan.threshold.column.name} ${plan.threshold.operator} ${plan.threshold.value}` : ''}.`
    : 'Query was validated but produced no result set.';

  const notices = [scopeNotice];
  if (dialect !== 'postgresql') {
    notices.push(
      `${DIALECT_NAMES[dialect]}: the statement is rendered in ${DIALECT_NAMES[dialect]} syntax and its rows are read from the same seeded dataset on the embedded PostgreSQL engine — no ${DIALECT_NAMES[dialect]} server was contacted.`,
    );
    if (llmAvailable()) {
      notices.push('Model candidates are PostgreSQL-only; this dialect is rendered from the validated rule plan.');
    }
  }
  if (!llmAvailable()) notices.push('Rule engine only: no OPENAI_API_KEY is configured, so model generation and judging are disabled.');
  if (model.error) notices.push(`Model call failed (${model.error}); rule-generated SQL was used.`);
  if (judge?.reason) notices.push(`Verifier: ${judge.reason}`);
  if (best.execution?.truncated) notices.push(`Result capped at ${config.maxRows} rows.`);
  if (!confident) notices.push(`Confidence ${confidence.score.toFixed(2)} is below the ${config.threshold} threshold — rephrase or name the column.`);

  const result = {
    ...base,
    status,
    scope: scopeInfo,
    schema: schemaView,
    link: linkView(link),
    ambiguity: ambiguity.ambiguous ? { ambiguous: true, prompt: ambiguity.prompt, reason: ambiguity.reason, options: ambiguity.options } : null,
    candidates: evaluated.map((entry) => ({
      sql: entry.guard.sql,
      origin: entry.candidate.origin,
      ok: entry.guard.ok,
      score: entry.rule,
      reasons: entry.guard.reasons,
    })),
    chosen: {
      sql: best.candidate.rendered || best.guard.sql,
      explanation: best.candidate.explanation || explainSql(plan),
      origin: best.candidate.origin,
      dialect,
    },
    checks,
    execution: best.execution
      ? {
          ok: best.execution.ok,
          columns: best.execution.columns,
          rows: best.execution.rows,
          rowCount: best.execution.rowCount,
          truncated: best.execution.truncated,
          durationMs: best.execution.durationMs ?? null,
          engine: dbState().engine,
          error: best.execution.error || null,
        }
      : null,
    confidence: { ...confidence, threshold: config.threshold, confident },
    answer: { summary },
    notice: notices.join(' '),
    durationMs: Date.now() - startedAt,
  };

  await writeAudit({
    ...actorFields,
    requestId,
    at: new Date().toISOString(),
    status,
    question: text,
    database,
    sql: best.guard.sql,
    rowCount: best.execution?.rowCount ?? null,
    score: confidence.score,
    threshold: config.threshold,
    engine,
    model: llmAvailable() ? config.model : null,
    durationMs: result.durationMs,
  });

  return result;
}

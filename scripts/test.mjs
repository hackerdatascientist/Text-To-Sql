import assert from 'node:assert/strict';
import { guard } from '../server/guard.js';
import { linkQuestion } from '../server/link.js';
import { compileDialect, planQuery, renderMongo } from '../server/generate.js';
import { filterSchemaForRole } from '../server/permissions.js';
import { getSchemaState } from '../server/schema.js';
import { runQuery } from '../server/pipeline.js';

const rawSchema = await getSchemaState();

// 1. Guard: LIMIT + OFFSET handling (must not duplicate LIMIT)
{
  const allowedTables = new Set(['students']);
  const allowedColumns = { students: ['id', 'name', 'internal_marks', 'external_marks', 'total_marks'] };

  const g1 = guard('SELECT name, total_marks FROM students ORDER BY total_marks DESC LIMIT 100 OFFSET 2', {
    allowedTables,
    allowedColumns,
    maxRows: 50,
  });
  assert.equal(g1.ok, true);
  assert.equal(g1.limitApplied, true);
  assert.equal(g1.limitRewritten, true);
  assert.match(g1.sql, /LIMIT 50 OFFSET 2$/i);
  assert.equal((g1.sql.match(/\bLIMIT\b/gi) || []).length, 1);

  const g2 = guard('SELECT name FROM students LIMIT 10 OFFSET 1', {
    allowedTables,
    allowedColumns,
    maxRows: 50,
  });
  assert.equal(g2.ok, true);
  assert.equal(g2.limitRewritten, false);
  assert.match(g2.sql, /LIMIT 10 OFFSET 1$/i);

  const g3 = guard('SELECT name FROM students OFFSET 1 LIMIT 100', {
    allowedTables,
    allowedColumns,
    maxRows: 50,
  });
  assert.equal(g3.ok, true);
  assert.equal(g3.limitRewritten, true);
  assert.match(g3.sql, /OFFSET 1 LIMIT 50$/i);
  assert.equal((g3.sql.match(/\bLIMIT\b/gi) || []).length, 1);

  const g4 = guard('SELECT id, name FROM students', {
    allowedTables,
    allowedColumns: { students: ['name', 'total_marks'] },
    maxRows: 50,
  });
  assert.equal(g4.ok, false);
  assert.ok(g4.reasons.includes('unknown_column:id') || g4.reasons.includes('column_not_allowed:students.id'));
}

// 2. Planner: string value filters + numeric thresholds
{
  const userSchema = filterSchemaForRole(rawSchema, { username: 'user', role: 'user' });
  const link = linkQuestion('Show total marks for Amit', userSchema);
  assert.ok(link.valueMatches.some((m) => m.column === 'name' && m.value === 'Amit'));
  const plan = planQuery({ table: link.table, measure: link.measure, question: 'Show total marks for Amit', link });
  const pgSql = compileDialect(plan, 'postgresql');
  assert.match(pgSql, /WHERE "name" = 'Amit'/);
  const mongo = renderMongo(plan);
  assert.match(mongo, /name: "Amit"/);
}

// 3. Role-based permissions in pipeline
{
  const guestRes = await runQuery({ question: 'Show internal marks', database: 'postgresql', actor: null });
  assert.equal(guestRes.scope.role, 'guest');
  assert.equal(guestRes.scope.restricted, true);
  assert.ok(!guestRes.schema?.columns.some((c) => c.name === 'internal_marks'));

  const userRes = await runQuery({
    question: 'Show student id',
    database: 'postgresql',
    actor: { username: 'user', role: 'user' },
  });
  assert.equal(userRes.scope.role, 'user');
  assert.equal(userRes.status, 'rejected');
  assert.match(userRes.notice, /restricted/i);

  const adminRes = await runQuery({
    question: 'Show total marks for Amit',
    database: 'postgresql',
    actor: { username: 'admin', role: 'admin' },
  });
  assert.equal(adminRes.scope.role, 'admin');
  assert.equal(adminRes.scope.restricted, false);
  assert.equal(adminRes.status, 'answer');
  assert.equal(adminRes.execution.rows.length, 1);
  assert.equal(adminRes.execution.rows[0][0], 'Amit');
}

console.log('All unit & integration checks passed.');

import { execute, executeMutation } from './db.js';
import { getSchemaState } from './schema.js';

/**
 * Admin database editor (behind the admin role). Every table and column is
 * resolved against the profiled schema, every value is a bound parameter, and
 * a row is addressed by its primary key — no free-form SQL is accepted.
 */

const quote = (name) => `"${String(name).replace(/"/g, '""')}"`;

async function primaryKeyFor(table) {
  const result = await execute(
    `select a.attname as name
       from pg_index i
       join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
      where i.indrelid = $1::regclass and i.indisprimary
      order by a.attnum`,
    [quote(table)],
  );
  if (result.ok && result.rows.length) return result.rows.map((row) => String(row[0]));
  return null;
}

async function tableMeta(table) {
  const state = await getSchemaState();
  const meta = state.tables.find((candidate) => candidate.name === table);
  if (!meta) throw new Error(`unknown_table:${table || '(missing)'}`);
  const primaryKey = (await primaryKeyFor(meta.name)) || [meta.columns[0].name];
  return { meta, primaryKey };
}

export async function listAdminTables() {
  const state = await getSchemaState();
  const tables = [];
  for (const table of state.tables) {
    const primaryKey = (await primaryKeyFor(table.name)) || [table.columns[0].name];
    tables.push({
      name: table.name,
      rowCount: table.rowCount,
      primaryKey,
      columns: table.columns.map((column) => ({
        name: column.name,
        type: column.type,
        numeric: column.numeric,
        nullable: column.nullable,
      })),
    });
  }
  return tables;
}

export async function readAdminRows(table, { limit = 50, offset = 0 } = {}) {
  const { meta, primaryKey } = await tableMeta(table);
  const order = quote(primaryKey[0]);
  const result = await execute(
    `select * from ${quote(meta.name)} order by ${order} limit $1 offset $2`,
    [limit, offset],
  );
  if (!result.ok) throw new Error(result.error);
  return {
    table: meta.name,
    primaryKey,
    columns: result.columns,
    rows: result.rows.map((row) => Object.fromEntries(result.columns.map((name, index) => [name, row[index]]))),
    total: meta.rowCount,
    limit,
    offset,
  };
}

function columnFor(meta, name) {
  const column = meta.columns.find((candidate) => candidate.name === name);
  if (!column) throw new Error(`unknown_column:${name}`);
  return column;
}

function coerce(column, value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const text = String(value).trim();
  if (text === '') return column.nullable ? null : '';
  if (column.numeric) {
    const number = Number(text);
    if (!Number.isFinite(number)) throw new Error(`invalid_number:${column.name}`);
    return number;
  }
  return text;
}

function keyValues(meta, primaryKey, key, offset = 0) {
  const source = key && typeof key === 'object' ? key : null;
  if (!source) throw new Error('key_required');
  const params = [];
  const clauses = [];
  for (const name of primaryKey) {
    if (!(name in source)) throw new Error(`key_missing:${name}`);
    const column = columnFor(meta, name);
    clauses.push(`${quote(name)} = $${offset + params.length + 1}`);
    params.push(coerce(column, source[name]));
  }
  return { clause: clauses.join(' and '), params };
}

function editableValues(meta, primaryKey, values) {
  const names = Object.keys(values || {}).filter((name) => !primaryKey.includes(name));
  if (!names.length) throw new Error('no_values');
  const params = [];
  const assignments = names.map((name) => {
    const column = columnFor(meta, name);
    params.push(coerce(column, values[name]));
    return `${quote(name)} = $${params.length}`;
  });
  return { assignments: assignments.join(', '), params };
}

async function refreshSchema() {
  // New values (names, thresholds) must be visible to the linker immediately.
  await getSchemaState(true);
}

export async function insertAdminRow(table, values) {
  const { meta, primaryKey } = await tableMeta(table);
  if (!values || typeof values !== 'object') throw new Error('values_required');
  const names = Object.keys(values);
  if (!names.length) throw new Error('no_values');

  const params = [];
  const placeholders = names.map((name) => {
    const column = columnFor(meta, name);
    params.push(coerce(column, values[name]));
    return `$${params.length}`;
  });
  const statement = `insert into ${quote(meta.name)} (${names
    .map(quote)
    .join(', ')}) values (${placeholders.join(', ')}) returning *`;

  const result = await executeMutation(statement, params);
  if (!result.ok) throw new Error(result.error);
  await refreshSchema();
  return { row: result.rows[0], statement, primaryKey };
}

export async function updateAdminRow(table, key, values) {
  const { meta, primaryKey } = await tableMeta(table);
  const changes = editableValues(meta, primaryKey, values);
  const where = keyValues(meta, primaryKey, key, changes.params.length);
  const statement = `update ${quote(meta.name)} set ${changes.assignments} where ${where.clause} returning *`;

  const result = await executeMutation(statement, [...changes.params, ...where.params]);
  if (!result.ok) throw new Error(result.error);
  if (!result.rows.length) throw new Error('row_not_found');
  await refreshSchema();
  return { row: result.rows[0], statement, primaryKey };
}

export async function deleteAdminRow(table, key) {
  const { meta, primaryKey } = await tableMeta(table);
  const where = keyValues(meta, primaryKey, key);
  const statement = `delete from ${quote(meta.name)} where ${where.clause} returning *`;

  const result = await executeMutation(statement, where.params);
  if (!result.ok) throw new Error(result.error);
  if (!result.rows.length) throw new Error('row_not_found');
  await refreshSchema();
  return { row: result.rows[0], statement, primaryKey };
}

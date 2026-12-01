// Admin database editor for the Text2Query Worker (D1/SQLite).
import { execute, executeMutation } from './db.js';
import { getSchemaState } from './schema.js';

const quote = (name) => `"${String(name).replace(/"/g, '""')}"`;

async function primaryKeyFor(db, table) {
  const r = await db.prepare(`PRAGMA table_info(${table})`).all();
  const cols = r.results || [];
  const pkCols = cols.filter((c) => c.pk > 0).sort((a, b) => a.pk - b.pk);
  if (pkCols.length) return pkCols.map((c) => c.name);
  if (cols.length) return [cols[0].name];
  return null;
}

async function tableMeta(db, table) {
  const state = await getSchemaState(db);
  const meta = state.tables.find((c) => c.name === table);
  if (!meta) throw new Error(`unknown_table:${table || '(missing)'}`);
  const primaryKey = (await primaryKeyFor(db, meta.name)) || [meta.columns[0].name];
  return { meta, primaryKey };
}

export async function listAdminTables(db) {
  const state = await getSchemaState(db);
  const tables = [];
  for (const table of state.tables) {
    const primaryKey = (await primaryKeyFor(db, table.name)) || [table.columns[0].name];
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

export async function readAdminRows(db, table, { limit = 50, offset = 0 } = {}) {
  const { meta, primaryKey } = await tableMeta(db, table);
  const order = quote(primaryKey[0]);
  const result = await execute(db, `SELECT * FROM ${quote(meta.name)} ORDER BY ${order} LIMIT ? OFFSET ?`, [limit, offset]);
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
  const column = meta.columns.find((c) => c.name === name);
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

function keyValues(meta, primaryKey, key) {
  const source = key && typeof key === 'object' ? key : null;
  if (!source) throw new Error('key_required');
  const params = [];
  const clauses = [];
  for (const name of primaryKey) {
    if (!(name in source)) throw new Error(`key_missing:${name}`);
    const column = columnFor(meta, name);
    clauses.push(`${quote(name)} = ?`);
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
    return `${quote(name)} = ?`;
  });
  return { assignments: assignments.join(', '), params };
}

export async function insertAdminRow(db, table, values) {
  const { meta, primaryKey } = await tableMeta(db, table);
  if (!values || typeof values !== 'object') throw new Error('values_required');
  const names = Object.keys(values);
  if (!names.length) throw new Error('no_values');
  const params = [];
  const placeholders = names.map((name) => {
    const column = columnFor(meta, name);
    params.push(coerce(column, values[name]));
    return '?';
  });
  const statement = `INSERT INTO ${quote(meta.name)} (${names.map(quote).join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
  const result = await executeMutation(db, statement, params);
  if (!result.ok) throw new Error(result.error);
  await getSchemaState(db);
  const returned = result.rows && result.rows.length ? result.rows[0] : null;
  return { row: returned || values, statement, primaryKey };
}

export async function updateAdminRow(db, table, key, values) {
  const { meta, primaryKey } = await tableMeta(db, table);
  const changes = editableValues(meta, primaryKey, values);
  const where = keyValues(meta, primaryKey, key);
  const statement = `UPDATE ${quote(meta.name)} SET ${changes.assignments} WHERE ${where.clause} RETURNING *`;
  const result = await executeMutation(db, statement, [...changes.params, ...where.params]);
  if (!result.ok) throw new Error(result.error);
  if (result.rowCount === 0) throw new Error('row_not_found');
  await getSchemaState(db);
  const row = result.rows && result.rows.length ? result.rows[0] : key;
  return { row, statement, primaryKey };
}

export async function deleteAdminRow(db, table, key) {
  const { meta, primaryKey } = await tableMeta(db, table);
  const where = keyValues(meta, primaryKey, key);
  const statement = `DELETE FROM ${quote(meta.name)} WHERE ${where.clause} RETURNING *`;
  const result = await executeMutation(db, statement, where.params);
  if (!result.ok) throw new Error(result.error);
  if (result.rowCount === 0) throw new Error('row_not_found');
  await getSchemaState(db);
  const row = result.rows && result.rows.length ? result.rows[0] : key;
  return { row, statement, primaryKey };
}

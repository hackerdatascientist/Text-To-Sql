import { config } from './config.js';
import { execute, getDb } from './db.js';

const NUMERIC_TYPES = new Set([
  'smallint',
  'integer',
  'bigint',
  'numeric',
  'real',
  'double precision',
  'decimal',
  'money',
]);

const TEXT_TYPES = new Set(['text', 'character varying', 'character', 'varchar', 'bpchar', 'name']);

const quoteIdent = (name) => `"${String(name).replace(/"/g, '""')}"`;

let cached = null;

/** Introspects public tables through information_schema, then samples values for linking. */
export async function getSchemaState(force = false) {
  if (cached && !force) return cached;

  const db = await getDb();
  const columns = await db.query(
    `select table_name, column_name, data_type, is_nullable, ordinal_position
       from information_schema.columns
      where table_schema = 'public'
      order by table_name, ordinal_position`,
  );

  const byTable = new Map();
  for (const row of columns.rows) {
    if (!byTable.has(row.table_name)) byTable.set(row.table_name, []);
    byTable.get(row.table_name).push({
      name: row.column_name,
      type: row.data_type,
      nullable: row.is_nullable === 'YES',
      numeric: NUMERIC_TYPES.has(row.data_type),
      text: TEXT_TYPES.has(row.data_type),
      temporal: /date|time/.test(row.data_type),
    });
  }

  const allowed = config.allowedTables.length
    ? new Set(config.allowedTables)
    : new Set(byTable.keys());

  const tables = [];
  for (const [name, cols] of byTable) {
    if (!allowed.has(name)) continue;

    const count = await execute(`select count(*)::int as n from ${quoteIdent(name)}`);
    const rowCount = count.ok && count.rows[0] ? Number(count.rows[0][0]) : null;

    for (const column of cols) {
      column.values = [];
      if (column.text || column.type === 'integer') {
        const sample = await execute(
          `select distinct ${quoteIdent(column.name)}::text as v
             from ${quoteIdent(name)}
            where ${quoteIdent(column.name)} is not null
            order by v
            limit 25`,
        );
        if (sample.ok) column.values = sample.rows.map((row) => String(row[0]));
      }
    }

    tables.push({ name, rowCount, columns: cols });
  }

  const allowedColumns = Object.fromEntries(tables.map((table) => [table.name, table.columns.map((c) => c.name)]));
  cached = {
    tables,
    tableNames: tables.map((table) => table.name),
    allowedColumns,
    profiledAt: new Date().toISOString(),
    source: 'information_schema.columns (public schema)',
  };
  return cached;
}

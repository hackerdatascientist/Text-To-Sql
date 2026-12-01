import { parseFirst } from 'pgsql-ast-parser';

const ALLOWED_STATEMENTS = new Set(['select', 'union', 'values', 'with']);
const BLOCKED_NODES = new Set([
  'insert',
  'update',
  'delete',
  'create table',
  'create index',
  'create view',
  'drop',
  'alter table',
  'truncate',
  'set',
  'show',
  'copy',
  'call',
  'do',
  'comment',
  'grant',
  'revoke',
  'transaction',
  'begin',
  'commit',
  'rollback',
]);
const BLOCKED_KEYWORDS =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|GRANT|REVOKE|TRUNCATE|COPY|VACUUM|CALL|EXECUTE|MERGE|SET|BEGIN|COMMIT|ROLLBACK|INTO|LISTEN|NOTIFY|REFRESH|REINDEX|CLUSTER|LOCK)\b/;

/** Removes comments and string literals so keyword scans cannot be fooled by them. */
function scanText(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .replace(/'(?:''|[^'])*'/g, "''")
    .replace(/"(?:""|[^"])*"/g, '""');
}

function walk(node, visit, seen = new Set()) {
  if (!node || typeof node !== 'object' || seen.has(node)) return;
  seen.add(node);
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit, seen);
    return;
  }
  visit(node);
  for (const key of Object.keys(node)) walk(node[key], visit, seen);
}

/**
 * SQL guard (diagram block 6). The generated statement is untrusted: it must
 * parse, be a single read-only SELECT, touch only allow-listed tables and
 * columns, and carry a LIMIT at or below the row cap.
 */
export function guard(rawSql, { allowedTables, allowedColumns, maxRows }) {
  const reasons = [];
  let sql = String(rawSql || '').trim();

  if (!sql) return failure(['empty_statement'], sql);
  sql = sql.replace(/;\s*$/, '');

  const scan = scanText(sql);
  if (scan.includes(';')) reasons.push('multiple_statements');
  if (BLOCKED_KEYWORDS.test(scan.toUpperCase())) reasons.push('blocked_keyword');

  let ast;
  try {
    ast = parseFirst(sql);
  } catch (error) {
    return failure([...reasons, 'parse_error'], sql, String(error.message || error));
  }

  const statementType = ast?.type || 'unknown';
  if (!ALLOWED_STATEMENTS.has(statementType)) reasons.push('not_read_only_select');

  const tables = new Set();
  const aliases = new Map();
  const refs = [];
  const aliasNames = new Set();

  walk(ast, (node) => {
    if (node.type === 'table') {
      const name = nm(node.name);
      if (name) tables.add(name);
      const alias = nm(node.alias);
      if (alias && name) aliases.set(alias, name);
    }
    if (node.type === 'ref' && typeof node.name === 'string' && node.name !== '*') {
      refs.push({ ...node, table: nm(node.table) });
    }
    if (BLOCKED_NODES.has(node.type)) reasons.push(`blocked_node:${node.type}`);
  });

  // Collect output aliases so ORDER BY / GROUP BY aliases are not mistaken for columns.
  walk(ast, (node) => {
    const alias = nm(node.alias);
    if (alias) aliasNames.add(alias);
  });

  for (const table of tables) {
    if (!allowedTables.has(table) && !isCteName(ast, table)) reasons.push(`table_not_allowed:${table}`);
  }

  const allColumns = new Set(Object.values(allowedColumns).flat());
  for (const ref of refs) {
    if (!ref.table) continue;
    const tableName = aliases.get(ref.table) || ref.table;
    if (!allowedColumns[tableName]) continue;
    if (!allowedColumns[tableName].includes(ref.name) && !aliasNames.has(ref.name)) {
      reasons.push(`column_not_allowed:${tableName}.${ref.name}`);
    }
  }
  for (const ref of refs) {
    if (!ref.table || !(aliases.get(ref.table) || ref.table in allowedColumns)) {
      if (!allColumns.has(ref.name) && !aliasNames.has(ref.name) && !isCteName(ast, ref.name)) {
        reasons.push(`unknown_column:${ref.name}`);
      }
    }
  }

  let limitApplied = false;
  let limitRewritten = false;
  const outerLimit = ast?.limit?.limit;
  const limitPattern = /\bLIMIT\s+(?:ALL|\d+)(?=(\s+OFFSET\s+\d+)?(\s*(?:--[^\n]*|\/\*[\s\S]*?\*\/))*\s*$)/i;

  if (outerLimit) {
    const value = outerLimit.type === 'integer' ? Number(outerLimit.value) : Infinity;
    if (!Number.isFinite(value) || value > maxRows) {
      if (limitPattern.test(sql)) {
        sql = sql.replace(limitPattern, `LIMIT ${maxRows}`);
      } else {
        sql = sql.replace(/\bLIMIT\s+(?:ALL|\d+)\b(?![\s\S]*\bLIMIT\b)/i, `LIMIT ${maxRows}`);
      }
      limitRewritten = true;
    }
    limitApplied = true;
  } else {
    const limitMatch = scan.match(/\bLIMIT\s+(\d+|ALL)\b(?![\s\S]*\bLIMIT\b)/i);
    if (limitMatch) {
      const value = limitMatch[1].toUpperCase() === 'ALL' ? Infinity : Number(limitMatch[1]);
      if (!Number.isFinite(value) || value > maxRows) {
        sql = sql.replace(/\bLIMIT\s+(?:ALL|\d+)\b(?![\s\S]*\bLIMIT\b)/i, `LIMIT ${maxRows}`);
        limitRewritten = true;
      }
      limitApplied = true;
    } else {
      sql = `${sql}\nLIMIT ${maxRows}`;
      limitApplied = true;
    }
  }

  const unique = [...new Set(reasons)];
  return {
    ok: unique.length === 0,
    sql,
    reasons: unique,
    statementType,
    tables: [...tables],
    limitApplied,
    limitRewritten,
    readOnly: ['select', 'union', 'with', 'values'].includes(statementType),
  };
}

function nm(value) {
  if (typeof value === 'string') return value;
  if (value && typeof value.name === 'string') return value.name;
  return null;
}

function isCteName(ast, name) {
  const bindings = ast?.bind ?? ast?.with;
  if (!Array.isArray(bindings)) return false;
  return bindings.some((binding) => nm(binding?.alias) === name || nm(binding?.name) === name);
}

function failure(reasons, sql, detail) {
  return {
    ok: false,
    sql,
    reasons,
    detail,
    statementType: 'unknown',
    tables: [],
    limitApplied: false,
    limitRewritten: false,
    readOnly: false,
  };
}

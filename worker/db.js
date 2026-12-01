// D1 (SQLite) adapter for the Text2Query Worker.
// Exposes the same shape as server/db.js: execute(sql, params) and executeMutation(sql, params).
import { config } from './config.js';

export function execute(db, sql, params = []) {
  return (async () => {
    try {
      const stmt = db.prepare(sql);
      const bound = params.length ? stmt.bind(...params) : stmt;
      const result = await bound.all();
      const rows = result.results || [];
      const columns = rows.length ? Object.keys(rows[0]) : [];
      // D1 .all() doesn't give field metadata for empty results; fall back to PRAGMA-less best effort.
      const truncated = rows.length > config.maxRows;
      const sliced = rows.slice(0, config.maxRows);
      return {
        ok: true,
        columns,
        rows: sliced.map((row) => columns.map((c) => toCell(row[c]))),
        rowCount: rows.length,
        truncated,
        durationMs: null,
      };
    } catch (error) {
      return { ok: false, error: String(error?.message || error), columns: [], rows: [], rowCount: 0, truncated: false };
    }
  })();
}

export function executeMutation(db, sql, params = []) {
  return (async () => {
    try {
      const stmt = db.prepare(sql);
      const bound = params.length ? stmt.bind(...params) : stmt;
      const result = await bound.all();
      const rows = result.results || [];
      const columns = rows.length ? Object.keys(rows[0]) : [];
      const changes = result.meta?.changes ?? rows.length;
      return {
        ok: true,
        columns,
        rows: rows.map((row) => Object.fromEntries(columns.map((c) => [c, toCell(row[c])]))),
        rowCount: changes,
      };
    } catch (error) {
      return { ok: false, error: String(error?.message || error), columns: [], rows: [], rowCount: 0 };
    }
  })();
}

export function dbState() {
  return { engine: 'sqlite (cloudflare d1)', readOnly: false };
}

function toCell(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'bigint') return Number(value);
  return String(value);
}

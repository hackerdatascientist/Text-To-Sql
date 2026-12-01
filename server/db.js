import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { config } from './config.js';

const seedPath = fileURLToPath(new URL('./seed.sql', import.meta.url));

let dbPromise = null;
const state = { readOnly: false, seedError: null };

/**
 * One connection, serialised statements: an admin write briefly opens the
 * session for writing, and a read must never land inside that window.
 */
let queue = Promise.resolve();
function withLock(task) {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function init() {
  const db = await PGlite.create();
  const seed = await readFile(seedPath, 'utf8');
  await db.exec(seed);

  // Engine-level read-only session: writes fail even if the SQL guard is bypassed.
  try {
    await db.exec('SET default_transaction_read_only = on;');
    state.readOnly = true;
  } catch {
    state.readOnly = false;
  }

  try {
    await db.exec(`SET statement_timeout = ${config.statementTimeoutMs};`);
  } catch {
    // PGlite may not expose statement_timeout; the JS timeout below still applies.
  }

  return db;
}

export function getDb() {
  if (!dbPromise) dbPromise = init();
  return dbPromise;
}

export function dbState() {
  return { engine: 'postgres (embedded, pglite)', readOnly: state.readOnly };
}

function timeoutPromise() {
  let timer;
  const promise = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`statement_timeout_${config.statementTimeoutMs}ms`)),
      config.statementTimeoutMs + 500,
    );
  });
  return { promise, clear: () => clearTimeout(timer) };
}

export async function execute(sql, params = []) {
  return withLock(async () => {
    const db = await getDb();
    const timeout = timeoutPromise();
    try {
      const result = await Promise.race([db.query(sql, params), timeout.promise]);
      const fields = result.fields || [];
      const truncated = result.rows.length > config.maxRows;
      const rows = result.rows.slice(0, config.maxRows).map((row) => fields.map((field) => toCell(row[field.name])));
      return {
        ok: true,
        columns: fields.map((field) => field.name),
        rows,
        rowCount: result.rows.length,
        truncated,
        durationMs: null,
      };
    } catch (error) {
      return { ok: false, error: String(error.message || error), columns: [], rows: [], rowCount: 0, truncated: false };
    } finally {
      timeout.clear();
    }
  });
}

/**
 * The only write path in the middleware: used by the admin database editor
 * with allow-listed tables/columns and bound parameters. It opens the session
 * for exactly one statement and closes it again.
 */
export async function executeMutation(sql, params = []) {
  return withLock(async () => {
    const db = await getDb();
    const timeout = timeoutPromise();
    try {
      await db.exec('SET default_transaction_read_only = off;');
      try {
        const result = await Promise.race([db.query(sql, params), timeout.promise]);
        const fields = result.fields || [];
        return {
          ok: true,
          columns: fields.map((field) => field.name),
          rows: result.rows.map((row) =>
            Object.fromEntries(fields.map((field) => [field.name, toCell(row[field.name])])),
          ),
          rowCount: result.rows.length,
        };
      } finally {
        try {
          await db.exec('SET default_transaction_read_only = on;');
        } catch {
          // the next write toggles it again anyway
        }
      }
    } catch (error) {
      return { ok: false, error: String(error.message || error), columns: [], rows: [], rowCount: 0 };
    } finally {
      timeout.clear();
    }
  });
}

function toCell(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'bigint') return Number(value);
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

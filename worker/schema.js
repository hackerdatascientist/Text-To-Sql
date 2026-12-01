// D1 schema profiling for the Text2Query Worker.
import { execute } from './db.js';
import { config } from './config.js';

const TABLES = ['students'];

export async function getSchemaState(db, force = false) {
  // Build a schema state object matching what pipeline.js expects.
  const allowed = config.allowedTables.length ? config.allowedTables : TABLES;
  const tables = [];
  for (const name of TABLES) {
    if (!allowed.includes(name)) continue;
    const raw = await db.prepare(`PRAGMA table_info(${name})`).all();
    const cols = raw.results || [];
    const columns = cols.map((c) => ({
      name: c.name,
      type: String(c.type || '').toLowerCase(),
      numeric: /int|real|float|double|numeric|dec/i.test(c.type || ''),
      text: /text|char|clob|varchar/i.test(c.type || ''),
      nullable: c.notnull === 0,
    }));
    const countRes = await execute(db, `SELECT COUNT(*) AS n FROM ${quote(name)}`);
    const rowCount = countRes.ok && countRes.rows.length ? Number(countRes.rows[0][0]) : 0;
    tables.push({ name, columns, rowCount });
  }
  const tableNames = tables.map((t) => t.name);
  const allowedColumns = Object.fromEntries(tables.map((t) => [t.name, t.columns.map((c) => c.name)]));
  return {
    source: 'd1',
    profiledAt: new Date().toISOString(),
    tables,
    tableNames,
    allowedColumns,
  };
}

export async function ensureSchema(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    internal_marks INTEGER NOT NULL,
    external_marks INTEGER NOT NULL,
    total_marks INTEGER NOT NULL
  )`).run();
  const r = await db.prepare('SELECT COUNT(*) AS n FROM students').first();
  if (!r || Number(r.n) === 0) {
    const seed = [
      [1, 'Rahul', 91, 94, 95],
      [2, 'Priya', 96, 88, 92],
      [3, 'Amit', 82, 96, 89],
      [4, 'Neha', 88, 85, 86],
      [5, 'Karan', 74, 91, 83],
      [6, 'Sara', 79, 76, 78],
    ];
    for (const row of seed) {
      await db.prepare('INSERT INTO students (id, name, internal_marks, external_marks, total_marks) VALUES (?,?,?,?,?)').bind(...row).run();
    }
  }
  // audit table
  await db.prepare(`CREATE TABLE IF NOT EXISTS audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT NOT NULL,
    user TEXT,
    role TEXT,
    requestId TEXT,
    status TEXT,
    question TEXT,
    database TEXT,
    sql TEXT,
    rowCount INTEGER,
    score REAL,
    threshold REAL,
    engine TEXT,
    model TEXT,
    durationMs INTEGER,
    kind TEXT,
    action TEXT,
    table_name TEXT,
    key TEXT
  )`).run();
}

export async function ensureSecret(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
  const r = await db.prepare("SELECT value FROM meta WHERE key = 'session_secret'").first();
  if (r && r.value) return String(r.value);
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const secret = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  await db.prepare("INSERT INTO meta (key, value) VALUES ('session_secret', ?)").bind(secret).run();
  return secret;
}

function quote(name) {
  return `"${String(name).replace(/"/g, '""')}"`;
}

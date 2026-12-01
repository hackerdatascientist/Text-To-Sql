import { randomUUID } from 'node:crypto';
import express from 'express';
import { config } from './config.js';
import { health, runQuery } from './pipeline.js';
import { getSchemaState } from './schema.js';
import { llmAvailable } from './llm.js';
import { readAudit, writeAudit } from './audit.js';
import { deleteAdminRow, insertAdminRow, listAdminTables, readAdminRows, updateAdminRow } from './admin.js';
import { authenticate, endSession, readSession, resetThrottle, startSession, throttle } from './auth.js';
import { filterSchemaForRole } from './permissions.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const address = req.ip || 'local';
  const limit = throttle(address);
  if (limit.blocked) {
    res.status(429).json({ error: 'too_many_attempts', retryAfterSeconds: limit.retryAfterSeconds });
    return;
  }
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'credentials_required' });
    return;
  }
  const user = authenticate(username, password);
  if (!user) {
    res.status(401).json({ error: 'invalid_credentials' });
    return;
  }
  resetThrottle(address);
  startSession(res, user);
  res.json({ user });
});

app.get('/api/auth/me', (req, res) => {
  const session = readSession(req);
  res.json({
    user: session
      ? { username: session.username, displayName: session.displayName, role: session.role }
      : null,
  });
});

app.post('/api/auth/logout', (req, res) => {
  endSession(req, res);
  res.json({ ok: true });
});

/** Role-scoped audit trail: admin reads every user, user reads only their own. */
app.get('/api/audit', async (req, res) => {
  const session = readSession(req);
  if (!session) {
    res.status(401).json({ error: 'auth_required' });
    return;
  }
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
  const entries = await readAudit({ limit: 200 });
  const scoped = session.role === 'admin' ? entries : entries.filter((entry) => entry.user === session.username);
  res.json({ scope: session.role === 'admin' ? 'all' : 'self', entries: scoped.slice(0, limit) });
});

function requireAdmin(req, res, next) {
  const session = readSession(req);
  if (!session) {
    res.status(401).json({ error: 'auth_required' });
    return;
  }
  if (session.role !== 'admin') {
    res.status(403).json({ error: 'admin_required' });
    return;
  }
  req.session = session;
  next();
}

async function logWrite(req, { action, table, key, statement, rowCount }) {
  await writeAudit({
    user: req.session.username,
    role: req.session.role,
    requestId: randomUUID(),
    at: new Date().toISOString(),
    status: 'write',
    kind: 'admin',
    action,
    table,
    key: key ? JSON.stringify(key) : null,
    sql: statement,
    rowCount,
  });
}

/* Admin-only database editor: read rows, insert, update and delete by primary key. */
app.get('/api/admin/tables', requireAdmin, async (_req, res) => {
  try {
    res.json({ tables: await listAdminTables() });
  } catch (error) {
    res.status(503).json({ error: String(error.message || error) });
  }
});

app.get('/api/admin/rows', requireAdmin, async (req, res) => {
  try {
    const table = typeof req.query.table === 'string' ? req.query.table : '';
    if (!table) {
      res.status(400).json({ error: 'table_required' });
      return;
    }
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    res.json(await readAdminRows(table, { limit, offset }));
  } catch (error) {
    res.status(400).json({ error: String(error.message || error) });
  }
});

app.post('/api/admin/rows', requireAdmin, async (req, res) => {
  try {
    const { table, values } = req.body || {};
    const result = await insertAdminRow(String(table || ''), values);
    const key = Object.fromEntries(result.primaryKey.map((name) => [name, result.row[name]]));
    await logWrite(req, { action: 'insert', table, key, statement: result.statement, rowCount: 1 });
    res.status(201).json({ ok: true, row: result.row });
  } catch (error) {
    res.status(400).json({ error: String(error.message || error) });
  }
});

app.patch('/api/admin/rows', requireAdmin, async (req, res) => {
  try {
    const { table, key, values } = req.body || {};
    const result = await updateAdminRow(String(table || ''), key, values);
    await logWrite(req, { action: 'update', table, key, statement: result.statement, rowCount: 1 });
    res.json({ ok: true, row: result.row });
  } catch (error) {
    res.status(error.message === 'row_not_found' ? 404 : 400).json({ error: String(error.message || error) });
  }
});

app.delete('/api/admin/rows', requireAdmin, async (req, res) => {
  try {
    const { table, key } = req.body || {};
    const result = await deleteAdminRow(String(table || ''), key);
    await logWrite(req, { action: 'delete', table, key, statement: result.statement, rowCount: 1 });
    res.json({ ok: true, row: result.row });
  } catch (error) {
    res.status(error.message === 'row_not_found' ? 404 : 400).json({ error: String(error.message || error) });
  }
});

app.get('/api/health', async (_req, res) => {
  try {
    res.json(await health());
  } catch (error) {
    res.status(503).json({ ok: false, error: String(error.message || error) });
  }
});

app.get('/api/schema', async (req, res) => {
  try {
    const state = filterSchemaForRole(await getSchemaState(), readSession(req));
    res.json({
      source: state.source,
      profiledAt: state.profiledAt,
      role: state.role,
      restricted: state.restricted,
      tables: state.tables.map((table) => ({
        name: table.name,
        rowCount: table.rowCount,
        columns: table.columns.map((column) => ({
          name: column.name,
          type: column.type,
          numeric: column.numeric,
          text: column.text,
        })),
      })),
    });
  } catch (error) {
    res.status(503).json({ error: String(error.message || error) });
  }
});

app.post('/api/query', async (req, res) => {
  const { question, database, interpretation } = req.body || {};
  if (typeof question !== 'string') {
    res.status(400).json({ error: 'question_required' });
    return;
  }
  try {
    const result = await runQuery({ question, database, interpretation, actor: readSession(req) });
    res.status(result.code === 'unsupported_dialect' ? 400 : 200).json(result);
  } catch (error) {
    console.error('[api] query failed:', error.message);
    res.status(500).json({ error: 'internal_error' });
  }
});

app.use((_req, res) => res.status(404).json({ error: 'not_found' }));

app.use((error, _req, res, _next) => {
  console.error('[api] unhandled:', error.message);
  res.status(500).json({ error: 'internal_error' });
});

await getSchemaState();
app.listen(config.port, config.host, () => {
  console.log(
    `[api] Text2Query middleware on http://${config.host}:${config.port} · ` +
      `db=embedded postgres · model=${llmAvailable() ? config.model : 'rules only'}`,
  );
});

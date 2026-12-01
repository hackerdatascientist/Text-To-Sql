import { setEnv } from './config.js';
import { ensureSchema, ensureSecret, getSchemaState } from './schema.js';
import { health, runQuery } from './pipeline.js';
import { authenticate, readSession, startSession, endSession, throttle, resetThrottle } from './auth.js';
import { readAudit, writeAudit } from './audit.js';
import { listAdminTables, readAdminRows, insertAdminRow, updateAdminRow, deleteAdminRow } from './admin.js';
import { filterSchemaForRole } from './permissions.js';

let schemaReady = null;
async function ready(db) {
  if (!schemaReady) {
    schemaReady = (async () => {
      await ensureSchema(db);
      return await ensureSecret(db);
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } });
}

async function handleApi(request, env) {
  const db = env.DB;
  const dbSecret = await ready(db);
  const secret = env.SESSION_SECRET || dbSecret || 'dev-secret-change-me';
  const secure = new URL(request.url).protocol === 'https:';
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // auth
  if (path === '/api/auth/login' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const { username, password } = body || {};
    const address = request.headers.get('cf-connecting-ip') || 'local';
    const limit = throttle(address);
    if (limit.blocked) return json({ error: 'too_many_attempts', retryAfterSeconds: limit.retryAfterSeconds }, 429);
    if (typeof username !== 'string' || typeof password !== 'string') return json({ error: 'credentials_required' }, 400);
    const user = await authenticate(username, password);
    if (!user) return json({ error: 'invalid_credentials' }, 401);
    resetThrottle(address);
    const res = json({ user });
    await startSession(res, user, secret, { secure });
    return res;
  }
  if (path === '/api/auth/me' && method === 'GET') {
    const session = await readSession(request, secret);
    return json({ user: session ? { username: session.username, displayName: session.displayName, role: session.role } : null });
  }
  if (path === '/api/auth/logout' && method === 'POST') {
    const res = json({ ok: true });
    endSession(res, { secure });
    return res;
  }

  // audit
  if (path === '/api/audit' && method === 'GET') {
    const session = await readSession(request, secret);
    if (!session) return json({ error: 'auth_required' }, 401);
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 10, 1), 100);
    const entries = await readAudit(db, { limit: 200 });
    const scoped = session.role === 'admin' ? entries : entries.filter((e) => e.user === session.username);
    return json({ scope: session.role === 'admin' ? 'all' : 'self', entries: scoped.slice(0, limit) });
  }

  // admin
  const requireAdmin = async () => {
    const session = await readSession(request, secret);
    if (!session) return { err: json({ error: 'auth_required' }, 401) };
    if (session.role !== 'admin') return { err: json({ error: 'admin_required' }, 403) };
    return { session };
  };

  if (path === '/api/admin/tables' && method === 'GET') {
    const { err } = await requireAdmin();
    if (err) return err;
    try { return json({ tables: await listAdminTables(db) }); }
    catch (e) { return json({ error: String(e?.message || e) }, 503); }
  }
  if (path === '/api/admin/rows' && method === 'GET') {
    const { err } = await requireAdmin();
    if (err) return err;
    try {
      const table = url.searchParams.get('table') || '';
      if (!table) return json({ error: 'table_required' }, 400);
      const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 50, 1), 100);
      const offset = Math.max(Number(url.searchParams.get('offset')) || 0, 0);
      return json(await readAdminRows(db, table, { limit, offset }));
    } catch (e) { return json({ error: String(e?.message || e) }, 400); }
  }
  if (path === '/api/admin/rows' && method === 'POST') {
    const { err, session } = await requireAdmin();
    if (err) return err;
    try {
      const body = await request.json().catch(() => ({}));
      const { table, values } = body || {};
      const result = await insertAdminRow(db, String(table || ''), values);
      const key = result.primaryKey ? Object.fromEntries(result.primaryKey.map((name) => [name, result.row[name]])) : null;
      await writeAudit(db, { user: session.username, role: session.role, requestId: crypto.randomUUID(), at: new Date().toISOString(), status: 'write', kind: 'admin', action: 'insert', table, key: key ? JSON.stringify(key) : null, sql: result.statement, rowCount: 1 });
      return json({ ok: true, row: result.row }, 201);
    } catch (e) { return json({ error: String(e?.message || e) }, 400); }
  }
  if (path === '/api/admin/rows' && method === 'PATCH') {
    const { err, session } = await requireAdmin();
    if (err) return err;
    try {
      const body = await request.json().catch(() => ({}));
      const { table, key, values } = body || {};
      const result = await updateAdminRow(db, String(table || ''), key, values);
      await writeAudit(db, { user: session.username, role: session.role, requestId: crypto.randomUUID(), at: new Date().toISOString(), status: 'write', kind: 'admin', action: 'update', table, key: key ? JSON.stringify(key) : null, sql: result.statement, rowCount: 1 });
      return json({ ok: true, row: result.row });
    } catch (e) {
      const msg = String(e?.message || e);
      return json({ error: msg }, msg === 'row_not_found' ? 404 : 400);
    }
  }
  if (path === '/api/admin/rows' && method === 'DELETE') {
    const { err, session } = await requireAdmin();
    if (err) return err;
    try {
      const body = await request.json().catch(() => ({}));
      const { table, key } = body || {};
      const result = await deleteAdminRow(db, String(table || ''), key);
      await writeAudit(db, { user: session.username, role: session.role, requestId: crypto.randomUUID(), at: new Date().toISOString(), status: 'write', kind: 'admin', action: 'delete', table, key: key ? JSON.stringify(key) : null, sql: result.statement, rowCount: 1 });
      return json({ ok: true, row: result.row });
    } catch (e) {
      const msg = String(e?.message || e);
      return json({ error: msg }, msg === 'row_not_found' ? 404 : 400);
    }
  }

  // health
  if (path === '/api/health' && method === 'GET') {
    try { return json(await health(db)); } catch (e) { return json({ ok: false, error: String(e?.message || e) }, 503); }
  }
  // schema
  if (path === '/api/schema' && method === 'GET') {
    try {
      const session = await readSession(request, secret);
      const state = filterSchemaForRole(await getSchemaState(db), session);
      return json({
        source: state.source,
        profiledAt: state.profiledAt,
        role: state.role,
        restricted: state.restricted,
        tables: state.tables.map((t) => ({ name: t.name, rowCount: t.rowCount, columns: t.columns.map((c) => ({ name: c.name, type: c.type, numeric: c.numeric, text: c.text })) })),
      });
    } catch (e) { return json({ error: String(e?.message || e) }, 503); }
  }
  // query
  if (path === '/api/query' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const { question, database, interpretation } = body || {};
    if (typeof question !== 'string') return json({ error: 'question_required' }, 400);
    try {
      const session = await readSession(request, secret);
      const result = await runQuery(db, { question, database, interpretation, actor: session });
      return json(result, result.code === 'unsupported_dialect' ? 400 : 200);
    } catch (e) {
      console.error('query failed', e);
      return json({ error: 'internal_error' }, 500);
    }
  }

  return json({ error: 'not_found' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    setEnv(env);
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env);
    }
    const assetResponse = await env.ASSETS.fetch(request);
    if (assetResponse.status !== 404) return assetResponse;
    return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
  },
};

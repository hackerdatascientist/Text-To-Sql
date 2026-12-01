// D1-backed audit log for the Text2Query Worker.

export async function writeAudit(db, record) {
  try {
    await db.prepare(`INSERT INTO audit (at, user, role, requestId, status, question, database, sql, rowCount, score, threshold, engine, model, durationMs, kind, action, table_name, key)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
      record.at || new Date().toISOString(),
      record.user || null,
      record.role || null,
      record.requestId || null,
      record.status || null,
      record.question || null,
      record.database || null,
      record.sql || null,
      record.rowCount ?? null,
      record.score ?? null,
      record.threshold ?? null,
      record.engine ? JSON.stringify(record.engine) : null,
      record.model || null,
      record.durationMs ?? null,
      record.kind || null,
      record.action || null,
      record.table || record.table_name || null,
      record.key || null,
    ).run();
    return true;
  } catch (e) {
    console.error('audit write failed', e);
    return false;
  }
}

export async function readAudit(db, { limit = 50 } = {}) {
  try {
    const r = await db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT ?').bind(limit).all();
    const rows = r.results || [];
    return rows.map((row) => ({
      requestId: row.requestId,
      at: row.at,
      status: row.status,
      question: row.question,
      database: row.database,
      sql: row.sql,
      rowCount: row.rowCount,
      score: row.score,
      durationMs: row.durationMs,
      user: row.user,
      role: row.role,
      kind: row.kind,
      action: row.action,
      table: row.table_name,
      key: row.key,
      engine: row.engine ? safeParse(row.engine) : undefined,
    }));
  } catch (e) {
    console.error('audit read failed', e);
    return [];
  }
}

function safeParse(s) { try { return JSON.parse(s); } catch { return s; } }

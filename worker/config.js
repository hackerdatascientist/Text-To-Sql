export const config = {
  baseUrl: 'https://freebuff.com/api/v1/paid',
  apiKey: '',
  model: 'gpt-4o-mini',
  threshold: 0.62,
  maxRows: 50,
  statementTimeoutMs: 5000,
  modelTimeoutMs: 12000,
  allowedTables: [],
};

export function setEnv(env) {
  config.baseUrl = (env.OPENAI_BASE_URL || 'https://freebuff.com/api/v1/paid').replace(/\/+$/, '');
  config.apiKey = (env.OPENAI_API_KEY || '').trim();
  config.model = env.OPENAI_MODEL || 'gpt-4o-mini';
  const t = Number(env.CONFIDENCE_THRESHOLD);
  if (Number.isFinite(t)) config.threshold = t;
  const m = Number(env.MAX_ROWS);
  if (Number.isFinite(m) && m > 0) config.maxRows = m;
  const s = Number(env.STATEMENT_TIMEOUT_MS);
  if (Number.isFinite(s) && s > 0) config.statementTimeoutMs = s;
  const mt = Number(env.MODEL_TIMEOUT_MS);
  if (Number.isFinite(mt) && mt > 0) config.modelTimeoutMs = mt;
  const at = (env.ALLOWED_TABLES || '').split(',').map((n) => n.trim()).filter(Boolean);
  if (at.length) config.allowedTables = at;
}

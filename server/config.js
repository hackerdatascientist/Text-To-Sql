import process from 'node:process';

/** Loads .env from the project root if present (Node >= 20.12). */
export function loadEnv() {
  try {
    process.loadEnvFile('.env');
  } catch {
    // no .env: every setting below falls back to its default
  }
}

loadEnv();

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const config = {
  host: process.env.SERVER_HOST || '127.0.0.1',
  port: num(process.env.SERVER_PORT, 8787),
  /** OpenAI-compatible endpoint. No key => rule engine only, stated in every response. */
  baseUrl: (process.env.OPENAI_BASE_URL || 'https://freebuff.com/api/v1/paid').replace(/\/+$/, ''),
  apiKey: (process.env.OPENAI_API_KEY || '').trim(),
  model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  threshold: num(process.env.CONFIDENCE_THRESHOLD, 0.62),
  maxRows: Math.max(1, num(process.env.MAX_ROWS, 50)),
  statementTimeoutMs: Math.max(200, num(process.env.STATEMENT_TIMEOUT_MS, 5000)),
  modelTimeoutMs: Math.max(1000, num(process.env.MODEL_TIMEOUT_MS, 12000)),
  /** Optional comma list; when empty every profiled public table is allowed. */
  allowedTables: (process.env.ALLOWED_TABLES || '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean),
};

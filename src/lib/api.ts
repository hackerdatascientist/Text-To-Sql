export type ApiEngine = { generator: 'llm' | 'rules'; verifier: 'llm' | 'rules' };

export type ApiHealth = {
  ok: boolean;
  database: { engine: string; readOnly: boolean };
  tables: { name: string; columns: number; rows: number | null }[];
  model: string | null;
  engine: ApiEngine;
  threshold: number;
  maxRows: number;
  profiledAt: string;
};

export type ApiColumn = { name: string; type: string };

export type ApiUser = { username: string; displayName: string; role: 'user' | 'admin' };

export type ApiAuditEntry = {
  requestId: string;
  at: string;
  status: string;
  question?: string;
  database?: string;
  sql?: string;
  rowCount?: number | null;
  score?: number | null;
  durationMs?: number | null;
  engine?: ApiEngine;
  user?: string;
  role?: string;
  ambiguity?: string;
  reasons?: string[];
  kind?: string;
  action?: string;
  table?: string;
  key?: string | null;
};

export type ClarifyOption = { id: string; label: string; field: string; hint: string };

export type ApiCheck = { label: string; ok: boolean; detail?: string };

export type ApiCandidate = { sql: string; origin: 'rules' | 'llm'; ok: boolean; score?: number; reasons: string[] };

export type ApiQuery = {
  status: 'answer' | 'clarify' | 'rejected' | 'error';
  requestId: string;
  database: string;
  dialect?: string | null;
  source: 'live';
  engine: ApiEngine;
  model: string | null;
  scope?: {
    role: 'guest' | 'user' | 'admin';
    restricted: boolean;
    allowedTables: string[];
    restrictedTables: string[];
    restrictedColumns: Record<string, string[]>;
  };
  schema?: { table: string; columns: ApiColumn[] } | null;
  link?: {
    tables: string[];
    columns: string[];
    values: { column: string; value: string }[];
    rewrite: string;
    comparison: { operator: string; value: number } | null;
    limit: number;
  } | null;
  ambiguity?: {
    ambiguous: boolean;
    prompt: string;
    reason: string;
    token: string | null;
    options: ClarifyOption[];
  } | null;
  candidates?: ApiCandidate[];
  chosen?: { sql: string; explanation: string; origin: string; dialect?: string };
  checks?: ApiCheck[];
  execution?: {
    ok: boolean;
    columns: string[];
    rows: (string | number | null)[][];
    rowCount: number;
    truncated: boolean;
    durationMs: number | null;
    engine?: string;
    error: string | null;
  } | null;
  confidence?: { score: number; threshold: number; confident: boolean; source: string };
  answer?: { summary: string };
  notice?: string;
  durationMs?: number;
  code?: string;
  error?: string;
};

async function request<T>(path: string, init?: RequestInit, timeoutMs = 20000): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(path, {
      ...init,
      signal: controller.signal,
      headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export function fetchHealth() {
  return request<ApiHealth>('/api/health', { method: 'GET' }, 6000);
}

export function fetchSchema() {
  return request<{
    role?: 'guest' | 'user' | 'admin';
    restricted?: boolean;
    tables: { name: string; rowCount?: number | null; columns: ApiColumn[] }[];
  }>('/api/schema', { method: 'GET' }, 6000);
}

export function askQuery(payload: { question: string; database: string; interpretation?: string }) {
  return request<ApiQuery>('/api/query', { method: 'POST', body: JSON.stringify(payload) }, 25000);
}

export type LoginResult = { ok: true; user: ApiUser } | { ok: false; error: string };

export async function login(payload: { username: string; password: string }): Promise<LoginResult> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await response.json().catch(() => null)) as { user?: ApiUser; error?: string } | null;
    if (response.ok && data?.user) return { ok: true, user: data.user };
    return { ok: false, error: typeof data?.error === 'string' ? data.error : 'login_failed' };
  } catch {
    return { ok: false, error: 'network_error' };
  }
}

export function fetchMe() {
  return request<{ user: ApiUser | null }>('/api/auth/me', { method: 'GET' }, 6000);
}

export function logout() {
  return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, 6000);
}

export function fetchAudit(limit = 10) {
  return request<{ scope: 'all' | 'self'; entries: ApiAuditEntry[] }>(`/api/audit?limit=${limit}`, { method: 'GET' }, 6000);
}

export type AdminColumn = { name: string; type: string; numeric: boolean; nullable: boolean };

export type AdminTable = {
  name: string;
  rowCount: number | null;
  primaryKey: string[];
  columns: AdminColumn[];
};

export type AdminRows = {
  table: string;
  primaryKey: string[];
  columns: string[];
  rows: Record<string, string | number | null>[];
  total: number | null;
  limit: number;
  offset: number;
};

type AdminResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function adminRequest<T>(path: string, init?: RequestInit): Promise<AdminResult<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
    });
    const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
    if (response.ok && body) return { ok: true, data: body };
    return { ok: false, error: typeof body?.error === 'string' ? body.error : `request_failed_${response.status}` };
  } catch {
    return { ok: false, error: 'network_error' };
  }
}

export function fetchAdminTables() {
  return adminRequest<{ tables: AdminTable[] }>('/api/admin/tables');
}

export function fetchAdminRows(table: string, limit = 50, offset = 0) {
  return adminRequest<AdminRows>(`/api/admin/rows?table=${encodeURIComponent(table)}&limit=${limit}&offset=${offset}`);
}

export function createAdminRow(table: string, values: Record<string, string | number | null>) {
  return adminRequest<{ ok: true; row: Record<string, string | number | null> }>('/api/admin/rows', {
    method: 'POST',
    body: JSON.stringify({ table, values }),
  });
}

export function updateAdminRow(
  table: string,
  key: Record<string, string | number | null>,
  values: Record<string, string | number | null>,
) {
  return adminRequest<{ ok: true; row: Record<string, string | number | null> }>('/api/admin/rows', {
    method: 'PATCH',
    body: JSON.stringify({ table, key, values }),
  });
}

export function deleteAdminRow(table: string, key: Record<string, string | number | null>) {
  return adminRequest<{ ok: true; row: Record<string, string | number | null> }>('/api/admin/rows', {
    method: 'DELETE',
    body: JSON.stringify({ table, key }),
  });
}

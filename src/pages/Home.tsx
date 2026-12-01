import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import {
  askQuery,
  createAdminRow,
  deleteAdminRow,
  fetchAdminRows,
  fetchAdminTables,
  fetchAudit,
  fetchSchema,
  updateAdminRow,
  type AdminRows,
  type AdminTable,
  type ApiAuditEntry,
  type ApiColumn,
  type ApiQuery,
} from '../lib/api';

function Login() {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('user');
  const [password, setPassword] = useState('user123');

  return (
    <main className="login">
      <h1>Sign in to Text2Query</h1>
      <p className="muted">Ambiguity-aware, role-scoped natural language query engine.</p>
      <div className="row-actions" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setUsername('user');
            setPassword('user123');
            setError('');
          }}
        >
          Fill Demo User
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setUsername('admin');
            setPassword('admin123');
            setError('');
          }}
        >
          Fill Demo Admin
        </button>
      </div>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError('');
          const result = await signIn({ username: username.trim(), password });
          if (!result.ok) {
            setError(
              result.error === 'invalid_credentials'
                ? 'Incorrect username or password.'
                : result.error === 'too_many_attempts'
                  ? 'Too many attempts. Try again later.'
                  : 'Unable to sign in. Check the server connection.',
            );
          }
          setBusy(false);
        }}
      >
        <label>
          Username
          <input
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}

function AuditPanel({ refreshToken }: { refreshToken: number }) {
  const [entries, setEntries] = useState<ApiAuditEntry[]>([]);
  const [scope, setScope] = useState<'all' | 'self'>('self');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    const res = await fetchAudit(15);
    if (res) {
      setEntries(res.entries);
      setScope(res.scope);
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshToken]);

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Audit trail ({scope === 'all' ? 'all accounts' : 'your requests'})</h2>
        <button type="button" className="secondary" disabled={busy} onClick={() => void load()}>
          {busy ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      {entries.length === 0 ? (
        <p className="muted">No audit entries recorded yet.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Status</th>
                <th>Request</th>
                <th>Rows</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={`${entry.requestId}-${entry.at}`}>
                  <td>{new Date(entry.at).toLocaleTimeString([], { hour12: false })}</td>
                  <td>{entry.user || 'guest'}</td>
                  <td>{entry.status}</td>
                  <td>{entry.action ? `${entry.action} ${entry.table ?? ''} ${entry.key ?? ''}`.trim() : entry.question || '—'}</td>
                  <td>{typeof entry.rowCount === 'number' ? entry.rowCount : '—'}</td>
                  <td>{typeof entry.score === 'number' ? entry.score.toFixed(2) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AdminPanel({ onMutate }: { onMutate: () => void }) {
  const [tables, setTables] = useState<AdminTable[]>([]);
  const [tableName, setTableName] = useState('');
  const [data, setData] = useState<AdminRows | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [newRow, setNewRow] = useState<Record<string, string>>({});

  const loadRows = useCallback(async (name: string) => {
    const res = await fetchAdminRows(name, 50, 0);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    setData(res.data);
  }, []);

  const loadAll = useCallback(async () => {
    const res = await fetchAdminTables();
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setTables(res.data.tables);
    const first = res.data.tables[0]?.name ?? '';
    setTableName(first);
    if (first) await loadRows(first);
  }, [loadRows]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleInsert() {
    if (!tableName) return;
    setBusy(true);
    setError('');
    const values = Object.fromEntries(Object.entries(newRow).filter(([, v]) => v !== ''));
    const res = await createAdminRow(tableName, values);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNewRow({});
    await loadRows(tableName);
    onMutate();
  }

  async function handleDelete(row: Record<string, string | number | null>) {
    if (!tableName || !data) return;
    const key = Object.fromEntries(data.primaryKey.map((pk) => [pk, row[pk]]));
    setBusy(true);
    setError('');
    const res = await deleteAdminRow(tableName, key);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    await loadRows(tableName);
    onMutate();
  }

  async function handleQuickBump(row: Record<string, string | number | null>) {
    if (!tableName || !data) return;
    const targetCol = data.columns.find((c) => c === 'total_marks');
    if (!targetCol || typeof row[targetCol] !== 'number') return;
    const key = Object.fromEntries(data.primaryKey.map((pk) => [pk, row[pk]]));
    setBusy(true);
    const res = await updateAdminRow(tableName, key, { [targetCol]: Number(row[targetCol]) + 1 });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    await loadRows(tableName);
    onMutate();
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Admin database editor</h2>
        <div className="row-actions">
          <select
            value={tableName}
            onChange={(e) => {
              setTableName(e.target.value);
              void loadRows(e.target.value);
            }}
          >
            {tables.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
          <button type="button" className="secondary" disabled={busy} onClick={() => tableName && void loadRows(tableName)}>
            Reload
          </button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {data.columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  {data.columns.map((col) => (
                    <td key={col}>
                      <input
                        aria-label={`new ${col}`}
                        placeholder={col}
                        value={newRow[col] ?? ''}
                        onChange={(e) => setNewRow((prev) => ({ ...prev, [col]: e.target.value }))}
                      />
                    </td>
                  ))}
                  <td>
                    <button type="button" disabled={busy} onClick={() => void handleInsert()}>
                      Add
                    </button>
                  </td>
                </tr>
                {data.rows.map((row, idx) => (
                  <tr key={idx}>
                    {data.columns.map((col) => (
                      <td key={col}>{String(row[col] ?? 'NULL')}</td>
                    ))}
                    <td className="row-actions">
                      {data.columns.includes('total_marks') && (
                        <button type="button" className="secondary" disabled={busy} onClick={() => void handleQuickBump(row)}>
                          +1 total
                        </button>
                      )}
                      <button type="button" className="secondary" disabled={busy} onClick={() => void handleDelete(row)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Workspace() {
  const { user, signOut } = useAuth();
  const [question, setQuestion] = useState('');
  const [database, setDatabase] = useState('postgresql');
  const [result, setResult] = useState<ApiQuery | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [auditToken, setAuditToken] = useState(0);
  const [schemaTables, setSchemaTables] = useState<{ name: string; columns: ApiColumn[] }[]>([]);

  const loadSchema = useCallback(async () => {
    const res = await fetchSchema();
    if (res?.tables) setSchemaTables(res.tables);
  }, []);

  useEffect(() => {
    void loadSchema();
  }, [loadSchema]);

  function clear() {
    setResult(null);
    setError('');
  }

  async function run(interpretation?: string) {
    clear();
    setBusy(true);
    const response = await askQuery({ question: question.trim(), database, interpretation });
    if (response) {
      setResult(response);
      setAuditToken((n) => n + 1);
    } else {
      setError('Query request failed. Check the server connection and try again.');
    }
    setBusy(false);
  }

  const execution = result?.execution;

  return (
    <main>
      <header>
        <div>
          <strong>Text2Query</strong>
          {user && (
            <span className="badge">
              {user.displayName} ({user.role})
            </span>
          )}
        </div>
        <button className="secondary" onClick={() => void signOut()}>
          Sign out
        </button>
      </header>

      {schemaTables.length > 0 && (
        <section className="panel">
          <h2>Permitted schema ({user?.role ?? 'guest'})</h2>
          {schemaTables.map((table) => (
            <p key={table.name} className="muted">
              <strong>{table.name}</strong>: {table.columns.map((c) => `${c.name} (${c.type})`).join(', ')}
            </p>
          ))}
        </section>
      )}

      <h1>Run a query</h1>
      <div className="row-actions" style={{ marginBottom: 12 }}>
        {[
          'Show students with the highest marks.',
          'List students who scored above 80 in external marks.',
          'Show marks for Amit',
        ].map((sample) => (
          <button
            key={sample}
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              clear();
              setQuestion(sample);
            }}
          >
            {sample}
          </button>
        ))}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
      >
        <label>
          Query dialect
          <select
            disabled={busy}
            value={database}
            onChange={(event) => {
              clear();
              setDatabase(event.target.value);
            }}
          >
            <option value="postgresql">PostgreSQL</option>
            <option value="mysql">MySQL</option>
            <option value="mongodb">MongoDB</option>
          </select>
        </label>
        <label>
          Your question
          <textarea
            required
            autoFocus
            disabled={busy}
            value={question}
            onChange={(event) => {
              clear();
              setQuestion(event.target.value);
            }}
          />
        </label>
        <button disabled={busy || !question.trim()}>{busy ? 'Running…' : 'Run query'}</button>
      </form>

      <section aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {result?.ambiguity && result.status === 'clarify' && (
          <div className="panel">
            <h2>{result.ambiguity.prompt}</h2>
            <p className="muted">{result.ambiguity.reason}</p>
            <div className="row-actions">
              {result.ambiguity.options.map((option) => (
                <button
                  type="button"
                  className="secondary choice"
                  key={option.id}
                  onClick={() => void run(option.id)}
                >
                  {option.label} ({option.field})
                </button>
              ))}
            </div>
          </div>
        )}
        {result?.chosen && (
          <>
            <h2>Generated query</h2>
            <pre>{result.chosen.sql}</pre>
            {result.chosen.explanation && <p className="muted">{result.chosen.explanation}</p>}
          </>
        )}
        {result?.checks && result.checks.length > 0 && (
          <ul className="checks">
            {result.checks.map((check) => (
              <li key={check.label}>
                {check.ok ? 'PASS' : 'FAIL'} — {check.label}
                {check.detail ? ` (${check.detail})` : ''}
              </li>
            ))}
          </ul>
        )}
        {result?.notice && <p className="muted">{result.notice}</p>}
        {(result?.error || execution?.error) && <p role="alert">{result?.error || execution?.error}</p>}
        {execution?.ok && (
          <>
            <h2>Results</h2>
            {execution.rows.length ? (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {execution.columns.map((column, i) => (
                        <th key={i}>{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {execution.rows.map((row, i) => (
                      <tr key={i}>
                        {row.map((cell, j) => (
                          <td key={j}>{String(cell ?? 'NULL')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No matching rows.</p>
            )}
          </>
        )}
      </section>

      <AuditPanel refreshToken={auditToken} />
      {user?.role === 'admin' && <AdminPanel onMutate={() => setAuditToken((n) => n + 1)} />}
    </main>
  );
}

export default function Home() {
  const { ready, user } = useAuth();
  useEffect(() => {
    if (ready) window.history.replaceState(null, '', user ? '/execute' : '/login');
  }, [ready, user]);
  if (!ready) return <main>Loading…</main>;
  return user ? <Workspace key={user.username} /> : <Login />;
}

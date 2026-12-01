import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Database, Loader2, Pencil, Plus, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  createAdminRow,
  deleteAdminRow,
  fetchAdminRows,
  fetchAdminTables,
  updateAdminRow,
  type AdminRows,
  type AdminTable,
} from '../lib/api';
import { useAuth } from '../lib/auth';
import { openAuthDialog } from '../lib/auth-events';

const display = (value: string | number | null) => (value === null || value === undefined ? 'NULL' : String(value));
const keyOf = (row: Record<string, string | number | null>, primaryKey: string[]) =>
  primaryKey.map((name) => String(row[name])).join('|');

function describeError(error: string) {
  if (error === 'admin_required') return 'The admin role is required — your session may have expired.';
  if (error === 'auth_required') return 'Sign in as admin — the middleware no longer knows this session.';
  if (error === 'not_found') return 'The running middleware does not expose the admin API.';
  if (error.startsWith('invalid_number:')) return `${error.split(':')[1]} must be a number.`;
  if (error === 'row_not_found') return 'That row no longer exists.';
  if (error.includes('duplicate key value')) return 'That primary key already exists.';
  if (error.includes('null value') || error.includes('not-null')) return 'A required column was left empty.';
  return error;
}

/** Admin-only database editor (diagram block 12): browse, insert, update and delete rows. */
export function AdminDatabase() {
  const { user, refresh } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [tables, setTables] = useState<AdminTable[]>([]);
  const [tableName, setTableName] = useState('');
  const [data, setData] = useState<AdminRows | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [draftKey, setDraftKey] = useState<Record<string, string | number | null>>({});
  const [adding, setAdding] = useState(false);
  const [newRow, setNewRow] = useState<Record<string, string>>({});

  const columns = data?.columns ?? [];
  const primaryKey = data?.primaryKey ?? [];
  const tableRef = useRef('');

  const loadRows = useCallback(
    async (name: string) => {
      setStatus('loading');
      const result = await fetchAdminRows(name, 50, 0);
      if (!result.ok) {
        setError(result.error);
        setStatus('error');
        if (result.error === 'auth_required' || result.error === 'admin_required') void refresh();
        return;
      }
      setData(result.data);
      setStatus('ready');
    },
    [refresh],
  );

  const loadAll = useCallback(async () => {
    setStatus('loading');
    setError('');
    const result = await fetchAdminTables();
    if (!result.ok) {
      setError(result.error);
      setStatus('error');
      if (result.error === 'auth_required' || result.error === 'admin_required') void refresh();
      return;
    }
    setTables(result.data.tables);
    const next = result.data.tables.some((table) => table.name === tableRef.current)
      ? tableRef.current
      : (result.data.tables[0]?.name ?? '');
    tableRef.current = next;
    setTableName(next);
    if (next) await loadRows(next);
  }, [loadRows, refresh]);

  useEffect(() => {
    if (!isAdmin) {
      setTables([]);
      setData(null);
      setStatus('idle');
      setError('');
      return;
    }
    void loadAll();
  }, [isAdmin, loadAll]);

  // A restarted middleware drops the session and the admin routes with it; retry on focus
  // rather than leaving the panel dead on the error it got when it first mounted.
  useEffect(() => {
    if (!isAdmin) return;
    const sync = () => {
      if (document.visibilityState === 'visible') void loadAll();
    };
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, [isAdmin, loadAll]);

  if (!isAdmin) {
    return (
      <div className="glass mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-400/[0.06] text-cyan-200/70">
              <Database className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-[13.5px] font-medium text-white">Database editor</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
                admin only · embedded postgres
              </p>
            </div>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400">
            locked
          </span>
        </div>
        <div className="px-4 py-5 sm:px-5">
          <p className="text-[12.5px] leading-relaxed text-slate-300">
            The stored rows are readable and editable with an admin session.
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
            Sign in as admin to browse public.students, change a value, insert a row or delete one. The user role
            cannot read or write table data directly.
          </p>
          <button type="button" onClick={openAuthDialog} className="btn-primary mt-4">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Sign in as admin
          </button>
        </div>
      </div>
    );
  }

  function startEdit(row: Record<string, string | number | null>) {
    setError('');
    setNotice('');
    setAdding(false);
    setEditingKey(keyOf(row, primaryKey));
    setDraftKey(Object.fromEntries(primaryKey.map((name) => [name, row[name]])));
    setDraft(
      Object.fromEntries(columns.map((name) => [name, row[name] === null || row[name] === undefined ? '' : String(row[name])])),
    );
  }

  async function saveEdit() {
    if (!tableName || !editingKey) return;
    setBusy(true);
    setError('');
    const values = Object.fromEntries(
      columns
        .filter((name) => !primaryKey.includes(name))
        .map((name) => [name, draft[name] === '' ? null : draft[name]]),
    );
    const result = await updateAdminRow(tableName, draftKey, values);
    setBusy(false);
    if (!result.ok) {
      setError(describeError(result.error));
      return;
    }
    setEditingKey(null);
    setNotice(`Row ${editingKey} updated.`);
    await loadRows(tableName);
  }

  async function removeRow(row: Record<string, string | number | null>) {
    if (!tableName) return;
    const key = Object.fromEntries(primaryKey.map((name) => [name, row[name]]));
    if (!window.confirm(`Delete row ${keyOf(row, primaryKey)} from ${tableName}? This cannot be undone.`)) return;
    setBusy(true);
    setError('');
    const result = await deleteAdminRow(tableName, key);
    setBusy(false);
    if (!result.ok) {
      setError(describeError(result.error));
      return;
    }
    setNotice(`Row ${keyOf(row, primaryKey)} deleted.`);
    await loadRows(tableName);
  }

  async function saveNew() {
    if (!tableName) return;
    const values = Object.fromEntries(Object.entries(newRow).filter(([, value]) => value !== ''));
    if (!Object.keys(values).length) {
      setError('Fill at least one column before adding a row.');
      return;
    }
    setBusy(true);
    setError('');
    const result = await createAdminRow(tableName, values);
    setBusy(false);
    if (!result.ok) {
      setError(describeError(result.error));
      return;
    }
    setAdding(false);
    setNewRow({});
    setNotice('Row inserted.');
    await loadRows(tableName);
  }

  return (
    <div className="glass mt-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-cyan-300/25 bg-cyan-400/10 text-cyan-200">
            <Database className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-[13.5px] font-medium text-white">Database editor</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
              admin only · embedded postgres
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="admin-table" className="sr-only">
            Table
          </label>
          <select
            id="admin-table"
            value={tableName}
            onChange={(event) => {
              const next = event.target.value;
              tableRef.current = next;
              setTableName(next);
              setEditingKey(null);
              setAdding(false);
              setNotice('');
              setError('');
              void loadRows(next);
            }}
            className="rounded-lg border border-white/10 bg-ink-950/80 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 outline-none focus:border-electric-400/50"
          >
            {(tables.length ? tables : [{ name: tableName || '—' }]).map((table) => (
              <option key={table.name} value={table.name}>
                public.{table.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => tableName && void loadRows(tableName)}
            disabled={status === 'loading'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-400 transition hover:border-white/25 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${status === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingKey(null);
              setAdding(true);
              setNotice('');
              setError('');
              setNewRow(Object.fromEntries(columns.map((name) => [name, ''])));
            }}
            disabled={adding}
            className="inline-flex items-center gap-1.5 rounded-lg border border-electric-400/30 bg-electric-500/10 px-2.5 py-1.5 text-[11px] text-electric-200 transition hover:border-electric-400/60 hover:text-white disabled:opacity-50"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add row
          </button>
        </div>
      </div>

      {error && data ? (
        <p role="alert" className="border-b border-rose-400/20 bg-rose-400/[0.05] px-4 py-2 text-[11.5px] text-rose-200 sm:px-5">
          {describeError(error)}
        </p>
      ) : null}
      {notice ? (
        <p className="border-b border-emerald-400/20 bg-emerald-400/[0.05] px-4 py-2 text-[11.5px] text-emerald-200 sm:px-5">
          {notice}
        </p>
      ) : null}

      {data && columns.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="bg-white/[0.03]">
                {columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-slate-500"
                  >
                    {column}
                    {primaryKey.includes(column) ? <span className="text-cyan-300/80"> · pk</span> : null}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 text-right font-mono text-[9px] uppercase tracking-[0.1em] text-slate-500">
                  actions
                </th>
              </tr>
            </thead>
            <tbody>
              {adding ? (
                <tr className="border-t border-white/[0.06] bg-electric-500/[0.04]">
                  {columns.map((column) => (
                    <td key={column} className="px-3 py-1.5">
                      <input
                        aria-label={`new ${column}`}
                        value={newRow[column] ?? ''}
                        onChange={(event) => setNewRow((current) => ({ ...current, [column]: event.target.value }))}
                        placeholder={primaryKey.includes(column) ? 'required' : 'null'}
                        className="w-full min-w-[80px] rounded border border-white/15 bg-ink-950/80 px-2 py-1 font-mono text-[11px] text-slate-100 outline-none focus:border-electric-400/60"
                      />
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => void saveNew()}
                      disabled={busy}
                      aria-label="Save new row"
                      className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-400/10 px-2 py-1 text-[10.5px] text-emerald-200 disabled:opacity-50"
                    >
                      {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdding(false);
                        setNewRow({});
                      }}
                      aria-label="Cancel new row"
                      className="ml-1 inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10.5px] text-slate-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              ) : null}

              {data.rows.map((row) => {
                const key = keyOf(row, primaryKey);
                const editing = editingKey === key;
                return (
                  <tr key={key} className="border-t border-white/[0.06]">
                    {columns.map((column) => (
                      <td key={column} className="max-w-[220px] truncate px-3 py-1.5 text-[11.5px]">
                        {editing ? (
                          <input
                            aria-label={`${column} value`}
                            value={draft[column] ?? ''}
                            onChange={(event) => setDraft((current) => ({ ...current, [column]: event.target.value }))}
                            disabled={primaryKey.includes(column)}
                            className={`w-full min-w-[80px] rounded border bg-ink-950/80 px-2 py-1 font-mono text-[11px] outline-none ${
                              primaryKey.includes(column)
                                ? 'border-white/5 text-slate-500'
                                : 'border-white/15 text-slate-100 focus:border-electric-400/60'
                            }`}
                          />
                        ) : (
                          <span
                            className={
                              row[column] === null
                                ? 'font-mono text-[10px] uppercase text-slate-600'
                                : column === 'name'
                                  ? 'text-slate-200'
                                  : 'font-mono text-slate-300'
                            }
                          >
                            {display(row[column])}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-3 py-1.5 text-right">
                      {editing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void saveEdit()}
                            disabled={busy}
                            aria-label={`Save row ${key}`}
                            className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-400/10 px-2 py-1 text-[10.5px] text-emerald-200 disabled:opacity-50"
                          >
                            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            aria-label={`Cancel edit ${key}`}
                            className="ml-1 inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10.5px] text-slate-300"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            aria-label={`Edit row ${key}`}
                            className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10.5px] text-slate-300 transition hover:border-electric-400/50 hover:text-white"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeRow(row)}
                            aria-label={`Delete row ${key}`}
                            className="ml-1 inline-flex items-center gap-1 rounded border border-rose-400/25 px-2 py-1 text-[10.5px] text-rose-200/80 transition hover:border-rose-400/60 hover:text-rose-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-4 py-4 sm:px-5">
          <p className="text-[11.5px] text-amber-200">
            {error ? describeError(error) : status === 'error' ? 'Could not read the table.' : 'Loading rows…'}
          </p>
          {error === 'not_found' ? (
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              The middleware returned 404, so the process serving port 8787 is probably an older build without the
              admin API. Restart it with <span className="font-mono text-slate-400">node server/index.js</span>.
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            {error === 'auth_required' || error === 'admin_required' ? (
              <button
                type="button"
                onClick={openAuthDialog}
                className="inline-flex items-center gap-1.5 rounded-lg border border-electric-400/30 bg-electric-500/10 px-2.5 py-1.5 text-[11px] text-electric-200"
              >
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Sign in as admin
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-white/30 hover:text-white"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Try again
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600 sm:px-5">
        <span>
          {data ? `${data.rows.length} of ${data.total ?? '?'} rows · limit ${data.limit}` : 'no table loaded'}
        </span>
        <span>admin writes · parameterised · schema checked</span>
      </div>

      <p className="border-t border-white/[0.06] px-4 py-2 text-[10px] leading-relaxed text-slate-600 sm:px-5">
        Writes run only for an admin session and only on allow-listed tables and columns — the table, the key
        and every value are validated and bound as parameters. Generated queries keep their read-only session;
        this editor is the deliberate exception. The database is embedded and in memory, so a middleware
        restart restores the seed rows.
      </p>
    </div>
  );
}

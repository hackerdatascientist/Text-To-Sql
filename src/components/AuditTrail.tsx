import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ScrollText } from 'lucide-react';
import { fetchAudit, type ApiAuditEntry } from '../lib/api';
import { useAuth } from '../lib/auth';
import { openAuthDialog } from '../lib/auth-events';

const statusTone: Record<string, string> = {
  answer: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  clarify: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  rejected: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
  error: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
  write: 'border-electric-400/30 bg-electric-500/10 text-electric-200',
};

function formatTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleTimeString([], { hour12: false });
}

/** Audit log (diagram block 13), scoped by role: admin sees every user, user sees their own. */
export function AuditTrail({ refreshToken }: { refreshToken: number }) {
  const { user } = useAuth();
  const [scope, setScope] = useState<'all' | 'self'>('self');
  const [entries, setEntries] = useState<ApiAuditEntry[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'error' | 'ready'>('idle');

  const load = useCallback(async () => {
    if (!user) return;
    setState('loading');
    const data = await fetchAudit(12);
    if (!data) {
      setState('error');
      return;
    }
    setScope(data.scope);
    setEntries(data.entries);
    setState('ready');
  }, [user]);

  useEffect(() => {
    if (!user) {
      setEntries([]);
      setState('idle');
      return;
    }
    void load();
  }, [user, refreshToken, load]);

  if (!user) return null;

  return (
    <div className="glass mt-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-electric-400/25 bg-electric-500/10 text-electric-300">
            <ScrollText className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-[13.5px] font-medium text-white">Audit trail</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
              {scope === 'all' ? 'every account · admin' : 'your requests · user'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400">
            {user.role} · {user.username}
          </span>
          <button
            type="button"
            onClick={() => void load()}
            disabled={state === 'loading'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-400 transition hover:border-white/25 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${state === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {state === 'error' ? (
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
          <p className="text-[11.5px] text-amber-200">
            Could not read the audit trail. Sessions live in the middleware&apos;s memory, so a restart signs you out.
          </p>
          <button
            type="button"
            onClick={openAuthDialog}
            className="rounded-lg border border-electric-400/30 bg-electric-500/10 px-2.5 py-1.5 text-[11px] text-electric-200"
          >
            Sign in again
          </button>
        </div>
      ) : null}

      {state !== 'error' && entries.length === 0 ? (
        <p className="px-4 py-4 text-[11.5px] text-slate-500 sm:px-5">
          {state === 'loading' ? 'Loading recent requests…' : 'No requests recorded for this account yet — ask a question above.'}
        </p>
      ) : null}

      {entries.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="bg-white/[0.03]">
                {['time', 'user', 'db', 'status', 'question', 'rows', 'score'].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-slate-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={`${entry.requestId}-${entry.at}`} className="border-t border-white/[0.06]">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-slate-400">
                    {formatTime(entry.at)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-slate-300">
                    {entry.user || 'guest'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-slate-500">
                    {entry.database || '—'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${
                        statusTone[entry.status] || 'border-white/10 text-slate-400'
                      }`}
                    >
                      {entry.status}
                    </span>
                  </td>
                  <td className="max-w-[280px] truncate px-3 py-2 text-[11px] text-slate-300">
                    {entry.action ? `${entry.action} ${entry.table ?? ''} ${entry.key ?? ''}`.trim() : entry.question || '—'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-slate-400">
                    {typeof entry.rowCount === 'number' ? entry.rowCount : '—'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-electric-200/80">
                    {typeof entry.score === 'number' ? entry.score.toFixed(2) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <p className="border-t border-white/[0.06] px-4 py-2 text-[10px] leading-relaxed text-slate-600 sm:px-5">
        One JSON line is appended per request by the middleware; the query above is attributed to the signed-in
        account. Guests are recorded as <span className="font-mono text-slate-500">guest</span>.
      </p>
    </div>
  );
}

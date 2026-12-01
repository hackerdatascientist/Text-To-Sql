import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Loader2, LogOut, ShieldCheck, UserRound, X } from 'lucide-react';
import { useAuth } from '../lib/auth';

type Role = 'user' | 'admin';

const demoAccounts: Record<Role, { username: string; password: string; blurb: string }> = {
  user: {
    username: 'user',
    password: 'user123',
    blurb: 'Runs questions and sees only their own audit trail.',
  },
  admin: {
    username: 'admin',
    password: 'admin123',
    blurb: 'Runs questions and can read the audit trail of every account.',
  },
};

export function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, signIn, signOut } = useAuth();
  const [role, setRole] = useState<Role>('user');
  const [username, setUsername] = useState(demoAccounts.user.username);
  const [password, setPassword] = useState(demoAccounts.user.password);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => usernameRef.current?.focus(), 80);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  function chooseRole(next: Role) {
    setRole(next);
    setUsername(demoAccounts[next].username);
    setPassword(demoAccounts[next].password);
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const result = await signIn({ username: username.trim(), password });
    setBusy(false);
    if (result.ok) {
      onClose();
      return;
    }
    setError(
      result.error === 'invalid_credentials'
        ? 'Wrong username or password.'
        : result.error === 'too_many_attempts'
          ? 'Too many attempts — wait a few minutes before trying again.'
          : 'Sign-in failed. Is the middleware running?',
    );
  }

  return (
    <>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            aria-label="Close sign-in dialog"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-ink-950/80 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md rounded-2xl border border-white/10 bg-ink-950/95 p-5 shadow-[0_30px_90px_-40px_rgba(0,0,0,0.95)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mono-label">{user ? 'Account' : 'Access'}</p>
                <h2 id="auth-title" className="mt-1 font-display text-[17px] font-medium text-white">
                  {user ? user.displayName : 'Sign in to Text2Query'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-slate-400 transition hover:border-white/25 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {user ? (
              <div className="mt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-electric-400/30 bg-electric-500/10 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-electric-200">
                    {user.role} · {user.username}
                  </span>
                  <span className="text-[11.5px] text-slate-400">
                    {user.role === 'admin' ? 'Audit trail: all users' : 'Audit trail: your requests only'}
                  </span>
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-slate-400">
                  Every question you run is recorded against this account. Sign out to return to the guest
                  session.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    onClose();
                  }}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-[12.5px] font-medium text-slate-200 transition hover:border-white/25 hover:text-white"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <>
                <div role="group" aria-label="Login role" className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-ink-950/60 p-1">
                  {(['user', 'admin'] as Role[]).map((option) => {
                    const selected = role === option;
                    const Icon = option === 'admin' ? ShieldCheck : UserRound;
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => chooseRole(option)}
                        className={`relative flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium transition ${
                          selected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {selected ? (
                          <motion.span
                            layoutId="auth-role-pill"
                            className="absolute inset-0 rounded-lg border border-electric-400/35 bg-electric-500/15"
                            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          />
                        ) : null}
                        <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                        <span className="relative z-10">Login as {option}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{demoAccounts[role].blurb}</p>

                <form onSubmit={submit} className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="auth-username" className="mono-label">
                      Username
                    </label>
                    <input
                      id="auth-username"
                      ref={usernameRef}
                      type="text"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      autoComplete="username"
                      spellCheck={false}
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-ink-950/80 px-3 py-2.5 text-[13px] text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-electric-400/50"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-password" className="mono-label">
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-ink-950/80 px-3 py-2.5 text-[13px] text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-electric-400/50"
                    />
                  </div>

                  {error ? (
                    <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-400/[0.06] px-3 py-2 text-[11.5px] text-rose-200">
                      {error}
                    </p>
                  ) : null}

                  <button type="submit" disabled={busy} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                    {busy ? 'Signing in…' : `Login as ${role}`}
                  </button>
                </form>

                <p className="mt-3 font-mono text-[10px] leading-relaxed text-slate-500">
                  Demo account: {demoAccounts[role].username} / {demoAccounts[role].password}
                </p>
                <p className="mt-2 text-[10.5px] leading-relaxed text-slate-600">
                  Demo authentication: passwords are scrypt-hashed, the session is an HttpOnly cookie in the
                  local middleware’s memory. No identity provider is connected.
                </p>
              </>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </>
  );
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchMe, login as loginRequest, logout as logoutRequest, type ApiUser } from './api';

type SignInResult = { ok: true } | { ok: false; error: string };

type AuthState = {
  user: ApiUser | null;
  ready: boolean;
  signIn: (credentials: { username: string; password: string }) => Promise<SignInResult>;
  signOut: () => Promise<void>;
  refresh: () => Promise<ApiUser | null>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const data = await fetchMe();
    const next = data?.user ?? null;
    setUser(next);
    setReady(true);
    return next;
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Sessions live in the middleware's memory, so a restart invalidates them.
  // Re-check when the tab regains focus instead of trusting stale client state.
  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [refresh]);

  const signIn = useCallback(async (credentials: { username: string; password: string }): Promise<SignInResult> => {
    const result = await loginRequest(credentials);
    if (result.ok) {
      setUser(result.user);
      setReady(true);
      return { ok: true };
    }
    return { ok: false, error: result.error };
  }, []);

  const signOut = useCallback(async () => {
    await logoutRequest();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, signIn, signOut, refresh }), [user, ready, signIn, signOut, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

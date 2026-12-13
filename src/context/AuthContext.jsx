import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../api';
import { formatMoney } from '../utils/helpers';

const AuthContext = createContext(null);

/**
 * Keeps the signed-in user. The JWT lives in localStorage; the user's details come from GET /api/auth/me.
 * status: 'loading' (checking a saved token) | 'ready' | 'offline' (server unreachable)
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(getToken() ? 'loading' : 'ready');

  const restore = useCallback(async () => {
    if (!getToken()) {
      setStatus('ready');
      return;
    }
    setStatus('loading');
    try {
      const { user: u } = await api.get('/auth/me');
      setUser(u);
      setStatus('ready');
    } catch (err) {
      if (err.status) {
        // The server answered and rejected the token: start fresh.
        setToken(null);
        setStatus('ready');
      } else {
        setStatus('offline');
      }
    }
  }, []);

  useEffect(() => {
    restore();
  }, [restore]);

  // api.js fires this when the server says the token is no longer valid.
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('pft:unauthorized', onExpired);
    return () => window.removeEventListener('pft:unauthorized', onExpired);
  }, []);

  const start = useCallback((res) => {
    setToken(res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(async (form) => {
    if (form.password !== form.confirm) throw new Error('The two passwords do not match.');
    start(await api.post('/auth/register', { name: form.name, email: form.email, password: form.password, currency: form.currency }));
  }, [start]);

  const login = useCallback(async ({ email, password }) => start(await api.post('/auth/login', { email, password })), [start]);
  const loginDemo = useCallback(async () => start(await api.post('/auth/demo')), [start]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async ({ name, currency, password }) => {
    const { user: u } = await api.patch('/auth/profile', { name, currency, ...(password ? { password } : {}) });
    setUser(u);
  }, []);

  const value = useMemo(
    () => ({ user, status, retry: restore, register, login, loginDemo, logout, updateProfile }),
    [user, status, restore, register, login, loginDemo, logout, updateProfile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Returns a money formatter bound to the signed-in user's currency. */
export function useMoney() {
  const { user } = useAuth();
  const currency = user?.currency || 'PKR';
  return useCallback((n, compact = false) => formatMoney(n, currency, compact), [currency]);
}

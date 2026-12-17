import { createContext, useContext, useCallback, useEffect, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('gym_user') || 'null'); } catch { return null; } });
  const [loading, setLoading] = useState(!!localStorage.getItem('gym_token'));

  const persist = (data) => {
    localStorage.setItem('gym_token', data.token);
    localStorage.setItem('gym_user', JSON.stringify(data.user));
    setUser(data.user);
  };

  useEffect(() => {
    if (!localStorage.getItem('gym_token')) { setLoading(false); return; }
    authApi.me()
      .then(({ data }) => { setUser(data.user); localStorage.setItem('gym_user', JSON.stringify(data.user)); })
      .catch(() => { localStorage.removeItem('gym_token'); localStorage.removeItem('gym_user'); setUser(null); })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => { const { data } = await authApi.login({ email, password }); persist(data); return data.user; }, []);
  const register = useCallback(async (payload) => { const { data } = await authApi.register(payload); persist(data); return data.user; }, []);
  const logout = useCallback(() => { localStorage.removeItem('gym_token'); localStorage.removeItem('gym_user'); setUser(null); }, []);
  const refreshUser = useCallback(async () => { const { data } = await authApi.me(); setUser(data.user); localStorage.setItem('gym_user', JSON.stringify(data.user)); return data.user; }, []);

  return <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, setUser }}>{children}</AuthContext.Provider>;
}

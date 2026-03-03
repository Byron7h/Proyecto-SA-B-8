import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';

const AUTH_STORAGE_KEY = import.meta.env.VITE_AUTH_STORAGE_KEY || 'pharm_usac_sa_access_token';

const AuthContext = createContext(null);

function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

export function AuthProvider({ children }) {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_STORAGE_KEY) || '');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const verifySession = async () => {
      const storedToken = localStorage.getItem(AUTH_STORAGE_KEY);

      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await authApi.verify();
        const data = resolveApiData(response);

        setUser(data.user ?? null);
        setToken(data.token || storedToken);

        if (data.token) {
          localStorage.setItem(AUTH_STORAGE_KEY, data.token);
        }
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        setUser(null);
        setToken('');
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, []);

  const login = async ({ username, password }) => {
    const response = await authApi.login({ username, password });
    const data = resolveApiData(response);

    const nextToken = data.accessToken || '';

    if (!nextToken) {
      throw new Error('La respuesta de login no incluyó token de acceso');
    }

    localStorage.setItem(AUTH_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(data.user ?? null);

    return data.user ?? null;
  };

  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setToken('');
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [user, token, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }

  return context;
}

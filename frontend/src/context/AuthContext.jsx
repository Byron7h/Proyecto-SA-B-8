import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authApi } from '../api/auth';
import { AuthContext } from './auth-context-instance';

const AUTH_STORAGE_KEY = import.meta.env.VITE_AUTH_STORAGE_KEY || 'pharm_usac_sa_access_token';

function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

function normalizeUser(user) {
  if (!user) {
    return null;
  }

  const normalizedRole = typeof user.rol === 'string'
    ? user.rol
    : user.rol?.name || 'SIN ROL';

  return {
    ...user,
    rol: normalizedRole,
  };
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

        setUser(normalizeUser(data.user ?? null));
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

  const login = useCallback(async ({ username, password }) => {
    const response = await authApi.login({ username, password });
    const data = resolveApiData(response);

    const nextToken = data.accessToken || '';

    if (!nextToken) {
      throw new Error('La respuesta de login no incluyó token de acceso');
    }

    localStorage.setItem(AUTH_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(normalizeUser(data.user ?? null));

    return data.user ?? null;
  }, []);

  const updateUser = useCallback((nextUser) => {
    if (!nextUser) {
      return;
    }

    setUser((prevUser) => ({
      ...(normalizeUser(prevUser) ?? {}),
      ...normalizeUser(nextUser),
    }));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setToken('');
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token),
      login,
      logout,
      updateUser,
    }),
    [user, token, isLoading, login, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

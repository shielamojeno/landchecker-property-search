import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/endpoints';

const AuthContext = createContext(null);
export const TOKEN_KEY = 'landchecker_token';

function readToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable (private mode) — session lasts until reload */
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(token));

  const startSession = useCallback(({ token: newToken, user: newUser }) => {
    writeToken(newToken);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    writeToken(null);
    setToken(null);
    setUser(null);
  }, []);

  // Validate a token restored from storage once on load.
  useEffect(() => {
    const stored = readToken();
    if (!stored) return undefined;

    let cancelled = false;
    authApi
      .me(stored)
      .then((data) => !cancelled && setUser(data.user))
      .catch((err) => {
        if (!cancelled && err.status === 401) logout();
      })
      .finally(() => !cancelled && setChecking(false));

    return () => {
      cancelled = true;
    };
  }, [logout]);

  const login = useCallback(async (email, password) => startSession(await authApi.login(email, password)), [startSession]);

  const register = useCallback(
    async (name, email, password) => startSession(await authApi.register(name, email, password)),
    [startSession],
  );

  const value = useMemo(
    () => ({ token, user, checking, isAuthenticated: Boolean(token), login, register, logout }),
    [token, user, checking, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

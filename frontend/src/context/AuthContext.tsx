import { createContext, useContext, useState, type ReactNode } from 'react';
import { authApi } from '../api/resources';
import { setTokens } from '../api/client';
import type { User } from '../api/types';

interface AuthContextValue {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = 'user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  });

  function persist(u: User | null) {
    setUser(u);
    if (u) localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    else localStorage.removeItem(STORAGE_KEY);
  }

  async function login(email: string, password: string) {
    const data = await authApi.login(email, password);
    setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    persist(data.user);
  }

  async function register(email: string, password: string, name: string) {
    const data = await authApi.register(email, password, name);
    setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    persist(data.user);
  }

  function logout() {
    setTokens(null);
    persist(null);
  }

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

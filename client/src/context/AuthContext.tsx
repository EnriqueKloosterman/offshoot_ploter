import React, { createContext, useContext, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { apiFetch, LEGACY_TOKEN_KEY, persistDevToken } from '../lib/api';

interface User {
  _id: string;
  authorId: string;
  name: string;
  email?: string;
  globalSettings?: { theme: string; canvasGrid: boolean };
  authorLibrary?: { globalTags: { tagId: string; label: string; color: string }[]; globalCharacters: any[] };
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Sin red: igualmente se descarta el estado local.
    }
    persistDevToken(undefined);
    setUser(null);
  }, []);

  useEffect(() => {
    // En producción se limpia el token que versiones anteriores guardaban en localStorage.
    if (!import.meta.env.DEV) localStorage.removeItem(LEGACY_TOKEN_KEY);

    const fetchUser = async () => {
      try {
        const res = await apiFetch('/api/auth/me');
        const json = await res.json();
        setUser(res.ok && json.status === 'success' ? json.data : null);
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok || json.status !== 'success') {
      throw new Error(json.message || 'Error al iniciar sesion');
    }
    persistDevToken(json.data.devToken);
    setUser(json.data.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const json = await res.json();
    if (!res.ok || json.status !== 'success') {
      throw new Error(json.message || 'Error al registrarse');
    }
    persistDevToken(json.data.devToken);
    setUser(json.data.user);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

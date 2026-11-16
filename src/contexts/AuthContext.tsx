import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { authApi } from "../api/authApi";
import { registerUnauthorizedHandler } from "../api/axiosClient";
import { env } from "../config/env";
import type { LoginRequest } from "../types/auth";
import type { User } from "../types/user";

interface AuthContextValue {
  user: User | null;
  isInitializing: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function assertAdminRole(user: User): void {
  if (user.role !== "admin") {
    throw new Error("Tài khoản này không có quyền truy cập trang Quản trị / Bác sĩ.");
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() =>
    Boolean(localStorage.getItem(env.tokenStorageKey)),
  );

  const logout = useCallback(() => {
    localStorage.removeItem(env.tokenStorageKey);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(logout);
    return () => registerUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    const token = localStorage.getItem(env.tokenStorageKey);
    if (!token) {
      return;
    }

    let cancelled = false;
    authApi
      .getMe()
      .then((me) => {
        assertAdminRole(me);
        if (!cancelled) {
          setUser(me);
        }
      })
      .catch(() => {
        localStorage.removeItem(env.tokenStorageKey);
        if (!cancelled) {
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    const tokenResponse = await authApi.login(credentials);
    localStorage.setItem(env.tokenStorageKey, tokenResponse.access_token);
    try {
      const me = await authApi.getMe();
      assertAdminRole(me);
      setUser(me);
    } catch (error) {
      localStorage.removeItem(env.tokenStorageKey);
      setUser(null);
      throw error;
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isInitializing, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}


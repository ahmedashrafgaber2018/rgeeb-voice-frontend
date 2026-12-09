"use client";

import type { LoginResult, LoginValues } from "@ahmedashrafgaber2018/ui";
import * as React from "react";
import { api, ApiError, getStoredToken, setStoredToken, VOICE_UNAUTHORIZED_EVENT } from "@/lib/api";

export interface VoiceUser {
  id: number;
  name: string;
  email: string;
  type: "admin" | "customer";
  client_id: number | null;
  /** Alias for migrated views that read `user.clientId`. */
  clientId?: number | null;
  permissions: string[];
}

interface AuthContextValue {
  user: VoiceUser | null;
  token: string | null;
  isAdmin: boolean;
  isLoading: boolean;
  loading: boolean;
  hasPermission: (perm: string) => boolean;
  login: (values: LoginValues) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<VoiceUser | null>;
}

const USER_STORAGE_KEY = "voice.auth.user";
const AuthContext = React.createContext<AuthContextValue | null>(null);

function readStoredUser(): VoiceUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as VoiceUser) : null;
  } catch {
    return null;
  }
}

function writeStoredUser(user: VoiceUser | null) {
  if (typeof window === "undefined") return;
  try {
    if (user) window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = React.useState<string | null>(null);
  const [user, setUser] = React.useState<VoiceUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const clearSession = React.useCallback(() => {
    setStoredToken(null);
    writeStoredUser(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = React.useCallback(async (): Promise<VoiceUser | null> => {
    const current = getStoredToken();
    if (!current) return null;
    try {
      const res = await api.get<{ data: VoiceUser }>("/profile");
      const next: VoiceUser = { ...res.data, clientId: res.data.client_id };
      writeStoredUser(next);
      setStoredToken(current, next.type);
      setUser(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  React.useEffect(() => {
    const savedToken = getStoredToken();
    const savedUser = readStoredUser();
    setToken(savedToken);
    setUser(savedUser);
    setIsLoading(false);
    if (savedToken) void refreshProfile();
  }, [refreshProfile]);

  // Voice API contract: 401 on any route means token expired/revoked -> redirect to /login.
  React.useEffect(() => {
    const onUnauthorized = () => {
      clearSession();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    };
    window.addEventListener(VOICE_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(VOICE_UNAUTHORIZED_EVENT, onUnauthorized);
  }, [clearSession]);

  const login = React.useCallback(async ({ email, password }: LoginValues): Promise<LoginResult> => {
    try {
      const res = await api.post<{ data: VoiceUser & { token: string } }>(
        "/login",
        { email, password },
        { skipAuthRedirect: true },
      );
      const { token: accessToken, ...rawProfile } = res.data;
      const profile: VoiceUser = { ...rawProfile, clientId: rawProfile.client_id };
      if (!accessToken) return { status: "error", message: "Missing token from server" };
      setStoredToken(accessToken, profile.type);
      writeStoredUser(profile);
      setToken(accessToken);
      setUser(profile);
      return { status: "ok" };
    } catch (err) {
      if (err instanceof ApiError) {
        return { status: "error", message: err.message };
      }
      return { status: "error", message: "Sign in failed" };
    }
  }, []);

  const logout = React.useCallback(async () => {
    try {
      await api.post("/logout", undefined, { skipAuthRedirect: true });
    } catch {
      // Clear local session regardless
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const hasPermission = React.useCallback(
    (perm: string) => Boolean(user?.permissions?.includes(perm)),
    [user],
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAdmin: user?.type === "admin",
      isLoading,
      loading: isLoading,
      hasPermission,
      login,
      logout,
      refreshProfile,
    }),
    [user, token, isLoading, hasPermission, login, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

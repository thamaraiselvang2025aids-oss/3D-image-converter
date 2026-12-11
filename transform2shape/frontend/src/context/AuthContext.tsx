import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { resolveApiUrl } from "../services/api";

export const USER_SESSION_KEY = "transform2shape-user";
export const AUTH_EXPIRED_EVENT = "transform2shape-auth-expired";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  loginWithResponse: (data: AuthSession) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function parseStoredSession(raw: string | null): AuthSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.token !== "string" ||
      !parsed.token.trim() ||
      parsed.token === "demo-session" ||
      !parsed.user ||
      typeof parsed.user.id !== "string" ||
      !parsed.user.id.trim() ||
      typeof parsed.user.email !== "string" ||
      !parsed.user.email.trim()
    ) {
      return null;
    }
    return {
      user: {
        id: parsed.user.id,
        name: typeof parsed.user.name === "string" ? parsed.user.name : parsed.user.email,
        email: parsed.user.email,
      },
      token: parsed.token,
    };
  } catch {
    return null;
  }
}

export function getStoredSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_SESSION_KEY);
  const parsed = parseStoredSession(raw);
  if (raw && !parsed) {
    window.localStorage.removeItem(USER_SESSION_KEY);
  }
  return parsed;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());
  const [isInitializing, setIsInitializing] = useState<boolean>(() => Boolean(getStoredSession()));

  const clearSessionState = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(USER_SESSION_KEY);
    }
    setSession(null);
  }, []);

  useEffect(() => {
    const initial = getStoredSession();
    if (!initial) {
      setIsInitializing(false);
      return;
    }

    let cancelled = false;
    fetch(resolveApiUrl("/api/auth/me", false), {
      headers: { Authorization: `Bearer ${initial.token}` },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          clearSessionState();
          return;
        }
        if (res.ok) {
          const user = (await res.json()) as AuthUser;
          if (user?.id && user?.email) {
            const nextSession: AuthSession = { user, token: initial.token };
            window.localStorage.setItem(USER_SESSION_KEY, JSON.stringify(nextSession));
            setSession(nextSession);
          }
        }
      })
      .catch(() => {
        // Keep stored session when backend is offline
      })
      .finally(() => {
        if (!cancelled) setIsInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clearSessionState]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === USER_SESSION_KEY) {
        setSession(parseStoredSession(event.newValue));
      }
    };
    const onAuthExpired = () => {
      clearSessionState();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(AUTH_EXPIRED_EVENT, onAuthExpired);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(AUTH_EXPIRED_EVENT, onAuthExpired);
    };
  }, [clearSessionState]);

  const loginWithResponse = useCallback((data: AuthSession) => {
    if (!data?.user?.id || !data?.user?.email || !data?.token) {
      throw new Error("Invalid authentication response.");
    }
    const nextSession: AuthSession = {
      user: {
        id: data.user.id,
        name: data.user.name || data.user.email,
        email: data.user.email,
      },
      token: data.token,
    };
    window.localStorage.setItem(USER_SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  const logout = useCallback(async () => {
    const activeToken = session?.token || getStoredSession()?.token || null;
    clearSessionState();
    if (activeToken) {
      try {
        await fetch(resolveApiUrl("/api/auth/logout", false), {
          method: "POST",
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      } catch {
        // Ignore network errors during logout; local state is already cleared
      }
    }
  }, [session?.token, clearSessionState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session?.user && session?.token),
      isInitializing,
      loginWithResponse,
      logout,
    }),
    [session, isInitializing, loginWithResponse, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

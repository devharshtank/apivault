"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ACTIVE_ENVIRONMENT_KEY } from "@/features/environments/hooks";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { ApiError } from "@/lib/api-client";
import {
  clearToken,
  getToken,
  notifySessionExpired,
  onSessionExpired,
  purgeExpiredToken,
  setToken,
  subscribeToken,
  tokenExpiresAt,
} from "@/lib/auth-token";
import type { Credentials, User } from "@/types/api";
import { authApi } from "./api";

/**
 * loading          restoring the session (or checking the token with the API)
 * authenticated    a user is signed in
 * unauthenticated  no valid session
 * error            the API could not be reached; the token is kept so a retry can work
 */
export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthValue {
  status: AuthStatus;
  user: User | null;
  /** Message to show when status is "error". */
  errorMessage: string | null;
  login: (credentials: Credentials) => Promise<void>;
  register: (credentials: Credentials) => Promise<User>;
  logout: () => void;
  retry: () => void;
}

const AUTH_ME_KEY = ["auth", "me"] as const;
// setTimeout cannot wait longer than a signed 32-bit number of milliseconds.
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [, setActiveEnvironment] = useLocalStorage<number | null>(ACTIVE_ENVIRONMENT_KEY, null);

  // undefined = not read yet (server render and hydration), null = signed out.
  const token = useSyncExternalStore<string | null | undefined>(
    subscribeToken,
    getToken,
    () => undefined,
  );

  const me = useQuery({
    queryKey: AUTH_ME_KEY,
    queryFn: authApi.me,
    enabled: typeof token === "string",
    staleTime: Infinity,
    retry: false,
  });

  const status: AuthStatus =
    token === undefined
      ? "loading"
      : token === null
        ? "unauthenticated"
        : me.data
          ? "authenticated"
          : me.error
            ? me.error instanceof ApiError && me.error.status === 401
              ? "unauthenticated"
              : "error"
            : "loading";

  // Treat an expired token as signed out without waiting for the API to say so,
  // and sign out on schedule if the tab stays open past the expiry time.
  useEffect(() => {
    if (!token) return;
    const expiresAt = tokenExpiresAt(token);
    if (expiresAt === null) return;

    const expire = () => {
      clearToken();
      notifySessionExpired();
    };
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      expire();
      return;
    }
    const timer = window.setTimeout(expire, Math.min(remaining, MAX_TIMEOUT_MS));
    return () => window.clearTimeout(timer);
  }, [token]);

  useEffect(() => {
    purgeExpiredToken();
    return onSessionExpired(() => toast.error("Your session expired. Sign in again."));
  }, []);

  // Keep cached data and per-user preferences from leaking between accounts.
  const previousToken = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (token === undefined) return;
    const previous = previousToken.current;
    previousToken.current = token;
    if (previous === undefined || previous === null || previous === token) return;

    setActiveEnvironment(null);
    if (token === null) void queryClient.clear();
    else void queryClient.resetQueries(); // another tab signed in as someone else
  }, [token, queryClient, setActiveEnvironment]);

  const login = useCallback(
    async (credentials: Credentials) => {
      const { access_token } = await authApi.login(credentials);
      setToken(access_token);
      try {
        // Shares the in-flight request with the useQuery above, so /me runs once.
        await queryClient.fetchQuery({
          queryKey: AUTH_ME_KEY,
          queryFn: authApi.me,
          staleTime: Infinity,
        });
      } catch (error) {
        clearToken();
        throw error;
      }
    },
    [queryClient],
  );

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user: status === "authenticated" ? (me.data ?? null) : null,
      errorMessage: status === "error" && me.error ? me.error.message : null,
      login,
      register: authApi.register,
      logout: clearToken,
      retry: () => void me.refetch(),
    }),
    [status, me, login],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

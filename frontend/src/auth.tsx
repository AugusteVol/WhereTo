import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Account, AccountRole, AuthResponse, LoginRequest } from "../types/account";

type AuthStatus = "loading" | "anonymous" | "authenticated" | "error";
type AuthState = { status: AuthStatus; session: AuthResponse | null; role: AccountRole | null; error: string | null };
type AuthContextValue = AuthState & {
  login: (request: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  authenticatedFetch: (url: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const requestHeader = { "X-WhereTo-Request": "1" };
const initialState: AuthState = { status: "loading", session: null, role: null, error: null };
const anonymousState: AuthState = { status: "anonymous", session: null, role: null, error: null };

function message(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

async function responseError(response: Response): Promise<Error> {
  const contentType = response.headers.get("content-type");
  if (contentType?.includes("json")) {
    try {
      const problem: unknown = await response.json();
      if (typeof problem === "object" && problem !== null && "title" in problem && typeof problem.title === "string")
        return new Error(problem.title);
    } catch (error) {
      return new Error(`Request failed with status ${response.status}: ${message(error)}`);
    }
  }
  return new Error(`Request failed with status ${response.status}.`);
}

function readSession(value: unknown): { session: AuthResponse; role: AccountRole | null } {
  if (typeof value !== "object" || value === null || !("token" in value) ||
      typeof value.token !== "string" || !("expiresAt" in value) ||
      typeof value.expiresAt !== "string" || !Number.isFinite(Date.parse(value.expiresAt)) ||
      !("account" in value) || typeof value.account !== "object" || value.account === null)
    throw new Error("The server returned an invalid authentication response.");

  const account = value.account;
  if (!("id" in account) || typeof account.id !== "number" ||
      !("name" in account) || typeof account.name !== "string" ||
      !("email" in account) || typeof account.email !== "string")
    throw new Error("The server returned invalid account information.");

  const payload = value.token.split(".")[1];
  if (!payload) throw new Error("The server returned an invalid access token.");
  let claims: unknown;
  try {
    claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    throw new Error("The server returned an invalid access token.");
  }
  if (typeof claims !== "object" || claims === null) throw new Error("The server returned an invalid access token.");
  const claimRole = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role" in claims
    ? claims["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]
    : "role" in claims ? claims.role : null;
  const role = claimRole === "Admin" || claimRole === "User" ? claimRole : null;
  const session: AuthResponse = {
    token: value.token,
    expiresAt: value.expiresAt,
    account: { id: account.id, name: account.name, email: account.email } satisfies Account,
  };
  return { session, role };
}

async function withSessionLock<T>(work: () => Promise<T>): Promise<T> {
  if (!navigator.locks || typeof BroadcastChannel === "undefined")
    throw new Error("This browser cannot safely coordinate authentication between tabs.");
  return navigator.locks.request("whereto-auth-session", work);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState);
  const stateRef = useRef(state);
  const generation = useRef(0);
  const refreshPromise = useRef<Promise<AuthResponse | null> | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);

  const publish = useCallback((next: AuthState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const refresh = useCallback((): Promise<AuthResponse | null> => {
    if (refreshPromise.current) return refreshPromise.current;
    const started = generation.current;
    const pending = withSessionLock(async () => {
      if (generation.current !== started) return null;
      const response = await fetch("/api/accounts/refresh", {
        method: "POST", headers: requestHeader, credentials: "same-origin",
      });
      if (generation.current !== started) return null;
      if (response.status === 401) {
        publish(anonymousState);
        return null;
      }
      if (!response.ok) throw await responseError(response);
      const { session, role } = readSession(await response.json());
      if (generation.current !== started) return null;
      publish({ status: "authenticated", session, role, error: null });
      return session;
    }).catch((error: unknown) => {
      if (generation.current === started)
        publish({ status: "error", session: null, role: null, error: message(error) });
      throw error;
    }).finally(() => {
      if (refreshPromise.current === pending) refreshPromise.current = null;
    });
    refreshPromise.current = pending;
    return pending;
  }, [publish]);

  const restoreSession = useCallback(async () => {
    await refresh();
  }, [refresh]);

  useEffect(() => {
    if (typeof BroadcastChannel !== "undefined") {
      const current = new BroadcastChannel("whereto-auth");
      channel.current = current;
      current.onmessage = (event: MessageEvent<unknown>) => {
        if (event.data !== "logout" && event.data !== "login") return;
        generation.current++;
        refreshPromise.current = null;
        publish(event.data === "login" ? initialState : anonymousState);
        if (event.data === "login") void restoreSession().catch(() => {
          // The error is exposed through authentication state.
        });
      };
    }
    void restoreSession().catch(() => {
      // The error is exposed through authentication state.
    });
    return () => {
      channel.current?.close();
      channel.current = null;
    };
  }, [publish, restoreSession]);

  const login = useCallback(async (request: LoginRequest) => {
    const started = ++generation.current;
    refreshPromise.current = null;
    await withSessionLock(async () => {
      if (started !== generation.current) throw new Error("Login was cancelled.");
      const response = await fetch("/api/accounts/login", {
        method: "POST",
        headers: { ...requestHeader, "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(request),
      });
      if (!response.ok) throw await responseError(response);
      const { session, role } = readSession(await response.json());
      if (started !== generation.current) throw new Error("Login was cancelled.");
      publish({ status: "authenticated", session, role, error: null });
      channel.current?.postMessage("login");
    });
  }, [publish]);

  const logout = useCallback(async () => {
    ++generation.current;
    refreshPromise.current = null;
    publish(anonymousState);
    channel.current?.postMessage("logout");
    await withSessionLock(async () => {
      const response = await fetch("/api/accounts/logout", {
        method: "POST", headers: requestHeader, credentials: "same-origin",
      });
      if (!response.ok) throw await responseError(response);
    });
  }, [publish]);

  const authenticatedFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    if (!url.startsWith("/api/") || url.startsWith("/api/accounts/login") ||
        url.startsWith("/api/accounts/refresh") || url.startsWith("/api/accounts/logout"))
      throw new Error("Authenticated requests must use an API endpoint other than authentication endpoints.");
    const started = generation.current;
    let session = stateRef.current.session;
    if (!session) throw new Error("Please sign in first.");
    if (Date.parse(session.expiresAt) <= Date.now() + 15_000) {
      session = await refresh();
      if (!session) throw new Error("Your session has expired. Please sign in again.");
    }
    const send = (token: string) => {
      const headers = new Headers(init.headers);
      headers.set("Authorization", `Bearer ${token}`);
      return fetch(url, { ...init, headers, credentials: "same-origin" });
    };
    const response = await send(session.token);
    if (response.status !== 401) return response;
    if (started !== generation.current) throw new Error("Your session has ended.");
    const current = stateRef.current.session;
    const renewed = current && current.token !== session.token ? current : await refresh();
    if (!renewed || started !== generation.current) throw new Error("Your session has expired. Please sign in again.");
    return send(renewed.token);
  }, [refresh]);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, restoreSession, authenticatedFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used within AuthProvider.");
  return auth;
}

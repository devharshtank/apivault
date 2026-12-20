/**
 * Access-token storage. This is the only module that knows where the token
 * lives, so moving to HttpOnly cookies later means changing this file (and
 * dropping the Authorization header in api-client.ts) and nothing else.
 *
 * All reads are guarded for the server, where `window` does not exist.
 */

const STORAGE_KEY = "apivault.accessToken";

type Listener = () => void;

const listeners = new Set<Listener>();
const sessionExpiredListeners = new Set<Listener>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function readStored(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function isExpired(token: string): boolean {
  const expiresAt = tokenExpiresAt(token);
  return expiresAt !== null && expiresAt <= Date.now();
}

/**
 * The usable token, or null. An expired token counts as no token, so it is
 * never sent to the API and never triggers a /me request.
 */
export function getToken(): string | null {
  const token = readStored();
  return token !== null && !isExpired(token) ? token : null;
}

/** Removes a stored token that has expired. Call once on startup. */
export function purgeExpiredToken(): void {
  const token = readStored();
  if (token !== null && isExpired(token)) clearToken();
}

export function setToken(token: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, token);
  } catch {
    // Storage can be blocked (private mode). The session then lasts until reload.
  }
  emit();
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing stored, nothing to clear.
  }
  emit();
}

/** For useSyncExternalStore. Also reacts to sign-in and sign-out in other tabs. */
export function subscribeToken(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Called when the API rejects a token we sent (expired, revoked, tampered). */
export function onSessionExpired(listener: Listener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

export function notifySessionExpired(): void {
  sessionExpiredListeners.forEach((listener) => listener());
}

/**
 * Expiry time in ms since the epoch, read from the JWT `exp` claim.
 * This only decodes the payload to save a round trip. It does not verify the
 * signature, and the server remains the authority on whether a token is valid.
 */
export function tokenExpiresAt(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims: unknown = JSON.parse(window.atob(base64));
    if (typeof claims === "object" && claims !== null && "exp" in claims) {
      const exp = (claims as { exp: unknown }).exp;
      if (typeof exp === "number") return exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

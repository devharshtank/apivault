import { sendGAEvent } from "@next/third-parties/google";

/** Google Analytics 4 measurement ID (G-XXXXXXXXXX). Analytics is off when it is unset. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export type Consent = "granted" | "denied";

const STORAGE_KEY = "apivault.analyticsConsent";

type Listener = () => void;

const listeners = new Set<Listener>();

// Used only when storage is blocked: the choice then lasts until reload.
let unsavedChoice: Consent | null = null;

/** The visitor's choice, or null if they have not made one. */
export function getConsent(): Consent | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "granted" || stored === "denied") return stored;
  } catch {
    // Fall through to the choice made on this page.
  }
  return unsavedChoice;
}

/** Save the choice. Pass null to forget it, which shows the banner again. */
export function setConsent(choice: Consent | null): void {
  unsavedChoice = null;
  try {
    if (choice === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    unsavedChoice = choice;
  }
  listeners.forEach((listener) => listener());
}

/** For useSyncExternalStore. Also reacts to a choice made in another tab. */
export function subscribeConsent(listener: Listener): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * Switch collection on or off for a page where gtag.js may already be running.
 * Switching it off also removes the cookies Google Analytics has set.
 */
export function setCollection(enabled: boolean): void {
  if (!GA_ID) return;
  // Google's documented opt-out flag: gtag.js sends nothing while it is true.
  (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = !enabled;
  if (!enabled) deleteAnalyticsCookies();
}

function deleteAnalyticsCookies(): void {
  // The cookies sit on the widest domain the browser allowed, so try each one.
  const labels = window.location.hostname.split(".");
  const domains = labels.map((_, index) => `; domain=.${labels.slice(index).join(".")}`);
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    for (const domain of ["", ...domains]) {
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
  }
}

/**
 * Record a GA4 recommended event, if the visitor accepted analytics. Never pass
 * user data here: no emails, request URLs, headers or bodies.
 */
export function trackEvent(name: "login" | "sign_up"): void {
  if (!GA_ID || getConsent() !== "granted") return;
  sendGAEvent("event", name, { method: "email" });
}

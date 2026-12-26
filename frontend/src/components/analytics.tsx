"use client";

import { useEffect, useSyncExternalStore } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";

import { Button } from "@/components/ui/button";
import {
  GA_ID,
  getConsent,
  setCollection,
  setConsent,
  subscribeConsent,
} from "@/lib/analytics";

/**
 * Loads Google Analytics only after the visitor accepts, and asks when they have
 * not chosen yet. The server renders nothing, so no page ships the Google script.
 */
export function Analytics() {
  const consent = useSyncExternalStore(subscribeConsent, getConsent, () => "unknown" as const);

  useEffect(() => {
    if (consent !== "unknown") setCollection(consent === "granted");
  }, [consent]);

  if (!GA_ID || consent === "unknown" || consent === "denied") return null;
  if (consent === "granted") return <GoogleAnalytics gaId={GA_ID} />;
  return <ConsentBanner />;
}

function ConsentBanner() {
  return (
    <section
      aria-labelledby="consent-title"
      className="fixed inset-x-4 bottom-4 z-40 rounded-xl border border-border-strong bg-surface p-5 text-foreground shadow-xl sm:right-auto sm:max-w-sm"
    >
      <h2 id="consent-title" className="font-display text-2xl leading-tight">
        Allow analytics cookies?
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Google Analytics shows us which pages are visited and how often people sign up or sign in.
        It stays off unless you accept.{" "}
        <a
          href="https://policies.google.com/technologies/partner-sites"
          target="_blank"
          rel="noreferrer"
          className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          How Google uses this data
        </a>
      </p>
      {/* Same look for both, so neither answer is pushed. */}
      <div className="mt-4 flex gap-2">
        <Button variant="outline" className="h-10 flex-1" onClick={() => setConsent("denied")}>
          Decline
        </Button>
        <Button variant="outline" className="h-10 flex-1" onClick={() => setConsent("granted")}>
          Accept
        </Button>
      </div>
    </section>
  );
}

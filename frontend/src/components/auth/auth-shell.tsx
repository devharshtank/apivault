import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/sunmark";

/**
 * Cobalt panel with a sample exchange on the left, the form on the right.
 * Small screens get the form only. The exchange is a static example, not live data.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid h-full overflow-y-auto lg:grid-cols-[5fr_6fr]">
      <aside className="starfield hidden flex-col justify-between bg-chrome p-12 text-chrome-foreground lg:flex">
        <Wordmark className="text-4xl" markClassName="size-10" />

        <div className="space-y-8">
          <h2 className="max-w-md font-display text-5xl leading-[1.02]">
            Send a request. Read exactly what came back.
          </h2>

          <div
            aria-hidden
            className="max-w-md overflow-hidden rounded-[10px] bg-band font-mono text-[13px] text-band-foreground"
          >
            <p className="border-b border-band-border px-5 py-3">
              <span className="text-method-get-dark">GET</span>{" "}
              <span className="text-band-secondary">https://api.example.com/orders/4821</span>
            </p>
            <div className="flex items-end justify-between px-5 pt-4 pb-5">
              <p className="flex items-baseline gap-3">
                <span className="font-display text-4xl leading-none text-status-ok-dark">200</span>
                <span className="font-sans text-base">OK</span>
              </p>
              <p className="font-display text-xl">118 ms</p>
            </div>
            <p className="border-t border-band-border px-5 py-2 font-sans text-xs text-band-secondary">
              Example response
            </p>
          </div>
        </div>

        <p className="max-w-sm text-sm text-chrome-muted">
          Your collections, environments and history are private to your account.
        </p>
      </aside>

      <main className="flex items-center justify-center bg-surface px-6 py-10">
        <div className="w-full max-w-sm">
          <Wordmark className="mb-10 text-4xl text-primary lg:hidden" markClassName="size-9" />
          {children}
        </div>
      </main>
    </div>
  );
}

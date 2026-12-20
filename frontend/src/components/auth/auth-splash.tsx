import { Sunmark } from "@/components/brand/sunmark";

/** Shown while the session is being restored, so protected content never flashes. */
export function AuthSplash({ label = "Restoring your session…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full flex-col items-center justify-center gap-5 bg-chrome text-chrome-foreground"
    >
      <Sunmark className="size-16 animate-spin text-chrome-foreground [animation-duration:6s]" />
      <p className="font-display text-5xl">PUSHAN</p>
      <div className="h-0.5 w-24 overflow-hidden rounded bg-white/20" aria-hidden>
        <div className="h-full w-1/3 animate-progress rounded bg-highlight" />
      </div>
      <p className="text-sm text-chrome-muted">{label}</p>
    </div>
  );
}

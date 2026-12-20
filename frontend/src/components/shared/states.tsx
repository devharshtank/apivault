import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  tone = "light",
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  /** "chrome" for the cobalt rail. */
  tone?: "light" | "chrome";
  className?: string;
}) {
  const chrome = tone === "chrome";
  return (
    <div className={cn("flex flex-col items-start gap-1 px-1 py-4", className)}>
      <p className={cn("font-display text-xl", chrome ? "text-chrome-foreground" : "text-foreground")}>
        {title}
      </p>
      {description ? (
        <p className={cn("max-w-sm text-sm", chrome ? "text-chrome-muted" : "text-muted-foreground")}>
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Alert variant="destructive" className={className}>
      <AlertTriangle aria-hidden />
      <AlertDescription className="text-foreground">
        <p className="break-words">{message}</p>
        {onRetry ? (
          <Button size="sm" variant="outline" className="mt-2" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

/** Section title: sentence case, no decoration. */
export function SectionLabel({
  children,
  tone = "light",
  className,
}: {
  children: ReactNode;
  tone?: "light" | "chrome";
  className?: string;
}) {
  return (
    <h2
      className={cn(
        "text-sm font-semibold",
        tone === "chrome" ? "text-chrome-foreground" : "text-foreground",
        className,
      )}
    >
      {children}
    </h2>
  );
}

import { Badge } from "@/components/ui/badge";
import { methodTextClass } from "@/lib/methods";
import { cn, statusTone } from "@/lib/utils";

export function MethodTag({
  method,
  onDark = false,
  className,
}: {
  method: string;
  /** Use on the cobalt frame, where the light-plane colours would not read. */
  onDark?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block w-12 shrink-0 font-mono text-[11px] font-semibold",
        methodTextClass(method, onDark),
        className,
      )}
    >
      {method.toUpperCase()}
    </span>
  );
}

const TONE_CLASSES = {
  success: "bg-primary-soft text-method-get",
  info: "bg-info/15 text-method-put",
  warning: "bg-warning/20 text-method-post",
  danger: "bg-danger/15 text-method-delete",
  muted: "bg-muted text-muted-foreground",
} as const;

export function StatusPill({ status, label }: { status: number | null; label?: string }) {
  return (
    <Badge
      variant="secondary"
      className={cn("rounded font-mono text-xs font-medium", TONE_CLASSES[statusTone(status)])}
    >
      {status ?? "ERR"}
      {label ? <span className="ml-1 font-sans">{label}</span> : null}
    </Badge>
  );
}

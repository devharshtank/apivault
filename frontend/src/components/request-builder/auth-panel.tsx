import { Lock } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const FUTURE_TYPES = ["No auth", "Bearer token", "Basic auth", "API key"];

/** Interface placeholder. Authentication is not implemented in this phase. */
export function AuthPanel() {
  return (
    <div className="max-w-lg space-y-4 py-2">
      <div>
        <p className="font-serif text-xl">Authentication is coming later</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Until then, add an <code className="font-mono text-[13px]">Authorization</code> header on
          the Headers tab. Use an environment variable such as{" "}
          <code className="font-mono text-[13px]">{"{{api_key}}"}</code> to keep the token out of the
          request.
        </p>
      </div>
      <div className="space-y-1.5 opacity-60">
        <Label htmlFor="auth-type" className="font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">
          <Lock className="size-3" aria-hidden /> Type
        </Label>
        <Select disabled value={FUTURE_TYPES[0]}>
          <SelectTrigger id="auth-type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FUTURE_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

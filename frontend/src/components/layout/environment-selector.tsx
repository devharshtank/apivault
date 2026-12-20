"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActiveEnvironment, useEnvironments } from "@/features/environments/hooks";

const NONE = "none";

export function EnvironmentSelector() {
  const { data: environments, isPending, isError } = useEnvironments();
  const { activeId, setActiveId } = useActiveEnvironment();

  return (
    <div className="flex items-center gap-1">
      <Select
        value={activeId === null ? NONE : String(activeId)}
        disabled={isPending || isError}
        onValueChange={(value) => setActiveId(value === NONE ? null : Number(value))}
      >
        <SelectTrigger
          size="sm"
          aria-label="Active environment"
          className="w-44 border-white/25 bg-white/10 text-[13px] text-chrome-foreground hover:bg-white/15 data-placeholder:text-chrome-muted dark:bg-white/10 [&_svg]:text-chrome-muted"
        >
          <SelectValue placeholder={isError ? "Unavailable" : "Loading…"} />
        </SelectTrigger>
        <SelectContent align="end">
          <SelectItem value={NONE}>No environment</SelectItem>
          {environments?.map((environment) => (
            <SelectItem key={environment.id} value={String(environment.id)}>
              {environment.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        asChild
        variant="ghost"
        size="icon-sm"
        className="text-chrome-foreground hover:bg-white/15 hover:text-chrome-foreground"
      >
        <Link href="/environments" aria-label="Manage environments" title="Manage environments">
          <Settings2 />
        </Link>
      </Button>
    </div>
  );
}

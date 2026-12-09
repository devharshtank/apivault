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
      <span className="hidden font-mono text-[10px] tracking-[0.14em] text-subtle uppercase sm:inline">
        Env
      </span>
      <Select
        value={activeId === null ? NONE : String(activeId)}
        disabled={isPending || isError}
        onValueChange={(value) => setActiveId(value === NONE ? null : Number(value))}
      >
        <SelectTrigger size="sm" aria-label="Active environment" className="w-40 text-xs">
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
      <Button asChild variant="ghost" size="icon-sm">
        <Link href="/environments" aria-label="Manage environments" title="Manage environments">
          <Settings2 />
        </Link>
      </Button>
    </div>
  );
}

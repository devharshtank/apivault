"use client";

import { useActiveEnvironment } from "@/features/environments/hooks";
import type { RequestDraft } from "@/features/requests/draft";
import { cn, extractVariables } from "@/lib/utils";

/**
 * Lists the {{variables}} used in the URL, headers and params, and whether the
 * active environment defines them. The backend substitutes these in the URL,
 * header values and param values (not in the body).
 */
export function VariableHints({ draft }: { draft: RequestDraft }) {
  const { active } = useActiveEnvironment();

  const sources = [
    draft.url,
    ...draft.params.filter((row) => row.enabled).flatMap((row) => [row.key, row.value]),
    ...draft.headers.filter((row) => row.enabled).flatMap((row) => [row.key, row.value]),
  ];
  const names = [...new Set(sources.flatMap(extractVariables))];
  if (names.length === 0) return null;

  return (
    <ul className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Variables used">
      <li className="text-subtle">
        {active ? `From ${active.name}` : "No environment selected"}
      </li>
      {names.map((name) => {
        const defined = active !== null && name in active.variables;
        return (
          <li
            key={name}
            title={defined ? "Defined in the active environment" : "Not defined, will be sent as written"}
            className={cn(
              "rounded px-1.5 py-0.5 font-mono",
              defined ? "bg-primary-soft text-method-get" : "bg-highlight/15 text-method-patch",
            )}
          >
            {`{{${name}}}`}
            <span className="sr-only">{defined ? " defined" : " not defined"}</span>
          </li>
        );
      })}
    </ul>
  );
}

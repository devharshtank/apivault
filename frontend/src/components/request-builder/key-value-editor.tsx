"use client";

import { Plus, X } from "lucide-react";

import { IconButton } from "@/components/shared/icon-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { emptyRow, type KeyValueRow } from "@/features/requests/draft";
import { cn } from "@/lib/utils";

interface KeyValueEditorProps {
  rows: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
  /** Used in accessible names, e.g. "header" or "parameter". */
  noun: string;
  keyPlaceholder: string;
  valuePlaceholder: string;
}

/** Keeps exactly one blank row at the end so there is always somewhere to type. */
function withTrailingBlank(rows: KeyValueRow[]): KeyValueRow[] {
  const last = rows[rows.length - 1];
  return last && !last.key && !last.value ? rows : [...rows, emptyRow()];
}

const GRID = "grid grid-cols-[1.75rem_1fr_1fr_1.75rem] items-center gap-1";

export function KeyValueEditor({
  rows,
  onChange,
  noun,
  keyPlaceholder,
  valuePlaceholder,
}: KeyValueEditorProps) {
  function update(id: number, patch: Partial<KeyValueRow>) {
    onChange(withTrailingBlank(rows.map((row) => (row.id === id ? { ...row, ...patch } : row))));
  }

  function remove(id: number) {
    const next = rows.filter((row) => row.id !== id);
    onChange(next.length ? withTrailingBlank(next) : [emptyRow()]);
  }

  const inputClass =
    "h-8 border-transparent bg-transparent font-mono text-[13px] shadow-none placeholder:font-sans hover:border-input focus-visible:bg-surface";

  return (
    <div role="group" aria-label={`${noun} table`}>
      <div
        className={cn(
          GRID,
          "border-b px-1 pb-1.5 font-mono text-[10px] tracking-[0.14em] text-subtle uppercase",
        )}
      >
        <span className="sr-only">Enabled</span>
        <span />
        <span className="pl-2">Key</span>
        <span className="pl-2">Value</span>
      </div>
      <ul>
        {rows.map((row, index) => {
          const blank = !row.key && !row.value;
          return (
            <li key={row.id} className={cn(GRID, "group border-b border-border/60 px-1 py-0.5")}>
              {blank ? (
                <span aria-hidden />
              ) : (
                <Checkbox
                  checked={row.enabled}
                  onCheckedChange={(checked) => update(row.id, { enabled: checked === true })}
                  aria-label={`Enable ${noun} ${index + 1}`}
                  className="mx-auto"
                />
              )}
              <Input
                value={row.key}
                onChange={(event) => update(row.id, { key: event.target.value })}
                placeholder={keyPlaceholder}
                aria-label={`${noun} ${index + 1} key`}
                spellCheck={false}
                autoComplete="off"
                className={cn(inputClass, !row.enabled && "text-subtle line-through")}
              />
              <Input
                value={row.value}
                onChange={(event) => update(row.id, { value: event.target.value })}
                placeholder={valuePlaceholder}
                aria-label={`${noun} ${index + 1} value`}
                spellCheck={false}
                autoComplete="off"
                className={cn(inputClass, !row.enabled && "text-subtle line-through")}
              />
              {blank ? (
                <Plus aria-hidden className="mx-auto size-3.5 text-border-strong" />
              ) : (
                <IconButton
                  label={`Remove ${noun} ${index + 1}`}
                  onClick={() => remove(row.id)}
                  className="size-6 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                >
                  <X />
                </IconButton>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

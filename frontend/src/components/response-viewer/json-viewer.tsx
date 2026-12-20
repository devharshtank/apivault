"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 100;
/** Containers nested deeper than this start collapsed. */
const DEFAULT_OPEN_DEPTH = 3;

interface JsonViewerProps {
  value: unknown;
  query: string;
}

export function JsonViewer({ value, query }: JsonViewerProps) {
  return (
    <div className="font-mono text-[13px] leading-6" role="tree" aria-label="JSON response">
      <JsonNode name={null} value={value} depth={0} query={query.trim().toLowerCase()} isLast />
    </div>
  );
}

function isContainer(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === "object" && value !== null;
}

function containsMatch(value: unknown, query: string, key?: string): boolean {
  if (key?.toLowerCase().includes(query)) return true;
  if (isContainer(value)) {
    const entries: [string, unknown][] = Array.isArray(value)
      ? value.map((item, index) => [String(index), item])
      : Object.entries(value);
    return entries.some(([entryKey, entryValue]) =>
      containsMatch(entryValue, query, Array.isArray(value) ? undefined : entryKey),
    );
  }
  return String(value).toLowerCase().includes(query);
}

/** Wraps case-insensitive matches of `query` in a highlight. `query` is lower-case. */
export function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  if (!query) return text;
  const lower = text.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let index = lower.indexOf(query);
  while (index !== -1) {
    if (index > cursor) parts.push(text.slice(cursor, index));
    parts.push(
      <mark key={index} className="rounded-sm bg-highlight/40 text-inherit">
        {text.slice(index, index + query.length)}
      </mark>,
    );
    cursor = index + query.length;
    index = lower.indexOf(query, cursor);
  }
  parts.push(text.slice(cursor));
  return parts;
}

interface JsonNodeProps {
  name: string | null;
  value: unknown;
  depth: number;
  query: string;
  isLast: boolean;
}

function JsonNode({ name, value, depth, query, isLast }: JsonNodeProps) {
  const [override, setOverride] = useState<boolean | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const comma = isLast ? "" : ",";
  const label =
    name === null ? null : (
      <>
        <span className="text-code-key">
          &quot;<Highlight text={name} query={query} />&quot;
        </span>
        <span className="text-code-punct">: </span>
      </>
    );

  if (!isContainer(value)) {
    return (
      <div role="treeitem" className="pl-5 break-all" aria-selected={false}>
        {label}
        <Primitive value={value} query={query} />
        <span className="text-code-punct">{comma}</span>
      </div>
    );
  }

  const isArray = Array.isArray(value);
  const entries: [string, unknown][] = isArray
    ? value.map((item, index) => [String(index), item])
    : Object.entries(value);
  const [openBrace, closeBrace] = isArray ? ["[", "]"] : ["{", "}"];

  const forcedOpen = query !== "" && containsMatch(value, query);
  const open = forcedOpen || (override ?? depth < DEFAULT_OPEN_DEPTH);
  const summary = `${entries.length} ${isArray ? "item" : "key"}${entries.length === 1 ? "" : "s"}`;

  if (entries.length === 0) {
    return (
      <div role="treeitem" className="pl-5" aria-selected={false}>
        {label}
        <span className="text-code-punct">
          {openBrace}
          {closeBrace}
          {comma}
        </span>
      </div>
    );
  }

  return (
    <div role="treeitem" aria-expanded={open} aria-selected={false}>
      <button
        type="button"
        onClick={() => setOverride(!open)}
        className="group -ml-0 flex w-full items-start gap-0.5 rounded text-left hover:bg-band-surface/70"
        aria-label={`${open ? "Collapse" : "Expand"} ${name ?? "root"}, ${summary}`}
      >
        <ChevronRight
          aria-hidden
          className={cn(
            "mt-1 size-4 shrink-0 text-code-punct transition-transform duration-100",
            open && "rotate-90",
          )}
        />
        <span>
          {label}
          <span className="text-code-punct">{openBrace}</span>
          {!open ? (
            <>
              <span className="px-1 text-code-punct/80 italic">{summary}</span>
              <span className="text-code-punct">
                {closeBrace}
                {comma}
              </span>
            </>
          ) : null}
        </span>
      </button>
      {open ? (
        <>
          <div role="group" className="ml-2 border-l border-band-border pl-3">
            {entries.slice(0, limit).map(([key, child], index) => (
              <JsonNode
                key={key}
                name={isArray ? null : key}
                value={child}
                depth={depth + 1}
                query={query}
                isLast={index === entries.length - 1}
              />
            ))}
            {entries.length > limit ? (
              <Button
                size="xs"
                variant="ghost"
                className="my-1 ml-5 text-band-secondary hover:bg-band-surface hover:text-band-foreground"
                onClick={() => setLimit((current) => current + PAGE_SIZE)}
              >
                Show {Math.min(PAGE_SIZE, entries.length - limit)} more of {entries.length - limit}
              </Button>
            ) : null}
          </div>
          <div className="pl-5 text-code-punct">
            {closeBrace}
            {comma}
          </div>
        </>
      ) : null}
    </div>
  );
}

function Primitive({ value, query }: { value: unknown; query: string }) {
  if (typeof value === "string") {
    return (
      <span className="text-code-string">
        &quot;<Highlight text={value} query={query} />&quot;
      </span>
    );
  }
  if (typeof value === "number") {
    return (
      <span className="text-code-number">
        <Highlight text={String(value)} query={query} />
      </span>
    );
  }
  return (
    <span className="text-code-literal">
      <Highlight text={String(value)} query={query} />
    </span>
  );
}

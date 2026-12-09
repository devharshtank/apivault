"use client";

import { useRef, type KeyboardEvent, type UIEvent } from "react";
import { AlignLeft, CheckCircle2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface BodyEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabledReason?: string;
}

type Validation = { state: "empty" } | { state: "valid" } | { state: "invalid"; message: string };

function validate(text: string): Validation {
  if (!text.trim()) return { state: "empty" };
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { state: "invalid", message: "The API accepts a JSON object only." };
    }
    return { state: "valid" };
  } catch (error) {
    return { state: "invalid", message: error instanceof Error ? error.message : "Invalid JSON" };
  }
}

const INDENT = "  ";

export function BodyEditor({ value, onChange, disabledReason }: BodyEditorProps) {
  const gutterRef = useRef<HTMLDivElement>(null);
  const lineCount = Math.max(value.split("\n").length, 12);
  const validation = validate(value);

  function onScroll(event: UIEvent<HTMLTextAreaElement>) {
    if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const target = event.currentTarget;
    const { selectionStart, selectionEnd } = target;
    onChange(value.slice(0, selectionStart) + INDENT + value.slice(selectionEnd));
    requestAnimationFrame(() => {
      target.selectionStart = target.selectionEnd = selectionStart + INDENT.length;
    });
  }

  function format() {
    try {
      onChange(JSON.stringify(JSON.parse(value), null, 2));
    } catch {
      toast.error("Fix the JSON errors before formatting.");
    }
  }

  return (
    <div className="flex h-full min-h-64 flex-col overflow-hidden rounded-md border border-band-border bg-band text-band-foreground">
      <div className="flex items-center justify-between border-b border-band-border px-3 py-1.5">
        <div className="flex items-center gap-1 text-xs">
          <span className="rounded bg-band-surface px-2 py-0.5 font-mono text-band-foreground">JSON</span>
          <span
            className="cursor-not-allowed rounded px-2 py-0.5 font-mono text-band-secondary/50"
            title={disabledReason}
            aria-disabled="true"
          >
            Raw text
          </span>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={format}
          disabled={validation.state !== "valid"}
          className="text-band-secondary hover:bg-band-surface hover:text-band-foreground"
        >
          <AlignLeft className="size-3.5" aria-hidden />
          Format
        </Button>
      </div>

      <div className="relative flex min-h-0 flex-1 font-mono text-[13px] leading-6">
        <div
          ref={gutterRef}
          aria-hidden
          className="w-10 shrink-0 overflow-hidden border-r border-band-border py-2 pr-2 text-right text-band-secondary/50 select-none"
        >
          {Array.from({ length: lineCount }, (_, index) => (
            <div key={index}>{index + 1}</div>
          ))}
        </div>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onScroll={onScroll}
          onKeyDown={onKeyDown}
          spellCheck={false}
          aria-label="Request body (JSON)"
          placeholder={'{\n  "name": "APIVault"\n}'}
          wrap="off"
          className="min-w-0 flex-1 resize-none overflow-auto bg-transparent px-3 py-2 whitespace-pre text-band-foreground caret-code-key placeholder:text-band-secondary/40 focus:outline-none"
        />
      </div>

      <div
        className={cn(
          "flex items-center gap-1.5 border-t border-band-border px-3 py-1.5 text-xs",
          validation.state === "invalid" ? "text-danger" : "text-band-secondary",
        )}
        aria-live="polite"
      >
        {validation.state === "valid" ? (
          <>
            <CheckCircle2 className="size-3.5 text-code-string" aria-hidden /> Valid JSON object
          </>
        ) : validation.state === "invalid" ? (
          <>
            <XCircle className="size-3.5" aria-hidden /> {validation.message}
          </>
        ) : (
          "Optional. Sent as a JSON object. Not used with GET."
        )}
      </div>
    </div>
  );
}

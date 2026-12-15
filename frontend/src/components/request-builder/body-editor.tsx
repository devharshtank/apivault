"use client";

import { useRef, type KeyboardEvent, type UIEvent } from "react";
import { AlignLeft, CheckCircle2, XCircle } from "lucide-react";

import { KeyValueEditor } from "@/components/request-builder/key-value-editor";
import { Button } from "@/components/ui/button";
import type { KeyValueRow } from "@/features/requests/draft";
import type { BodyMode } from "@/types/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface BodyEditorProps {
  mode: BodyMode;
  onModeChange: (mode: BodyMode) => void;
  value: string;
  onChange: (value: string) => void;
  formRows: KeyValueRow[];
  onFormRowsChange: (rows: KeyValueRow[]) => void;
}

const MODES: { id: BodyMode; label: string }[] = [
  { id: "json", label: "JSON" },
  { id: "text", label: "Raw text" },
  { id: "form", label: "Form" },
];

type Validation = { state: "empty" } | { state: "valid" } | { state: "invalid"; message: string };

function validate(text: string): Validation {
  if (!text.trim()) return { state: "empty" };
  try {
    JSON.parse(text);
    return { state: "valid" };
  } catch (error) {
    return { state: "invalid", message: error instanceof Error ? error.message : "Invalid JSON" };
  }
}

const HINTS: Record<BodyMode, string> = {
  json: "Optional. Any valid JSON. Not used with GET.",
  text: "Optional. Sent as plain text. Not used with GET.",
  form: "Optional. Sent as application/x-www-form-urlencoded. Not used with GET.",
};

const INDENT = "  ";

export function BodyEditor({
  mode,
  onModeChange,
  value,
  onChange,
  formRows,
  onFormRowsChange,
}: BodyEditorProps) {
  const gutterRef = useRef<HTMLDivElement>(null);
  const lineCount = Math.max(value.split("\n").length, 12);
  const validation: Validation = mode === "json" ? validate(value) : { state: "empty" };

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
        <div className="flex items-center gap-1 text-xs" role="tablist" aria-label="Body type">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => onModeChange(item.id)}
              className={cn(
                "rounded px-2 py-0.5 font-mono",
                mode === item.id
                  ? "bg-band-surface text-band-foreground"
                  : "text-band-secondary hover:text-band-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={format}
          disabled={mode !== "json" || validation.state !== "valid"}
          className="text-band-secondary hover:bg-band-surface hover:text-band-foreground"
        >
          <AlignLeft className="size-3.5" aria-hidden />
          Format
        </Button>
      </div>

      {mode === "form" ? (
        <div className="min-h-0 flex-1 overflow-auto bg-background p-3 text-foreground">
          <KeyValueEditor
            rows={formRows}
            onChange={onFormRowsChange}
            noun="form field"
            keyPlaceholder="Field name"
            valuePlaceholder="Value"
          />
        </div>
      ) : (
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
          aria-label={mode === "json" ? "Request body (JSON)" : "Request body (raw text)"}
          placeholder={mode === "json" ? '{\n  "name": "APIVault"\n}' : "Plain text body"}
          wrap="off"
          className="min-w-0 flex-1 resize-none overflow-auto bg-transparent px-3 py-2 whitespace-pre text-band-foreground caret-code-key placeholder:text-band-secondary/40 focus:outline-none"
        />
      </div>
      )}

      <div
        className={cn(
          "flex items-center gap-1.5 border-t border-band-border px-3 py-1.5 text-xs",
          validation.state === "invalid" ? "text-danger" : "text-band-secondary",
        )}
        aria-live="polite"
      >
        {validation.state === "valid" ? (
          <>
            <CheckCircle2 className="size-3.5 text-code-string" aria-hidden /> Valid JSON
          </>
        ) : validation.state === "invalid" ? (
          <>
            <XCircle className="size-3.5" aria-hidden /> {validation.message}
          </>
        ) : (
          HINTS[mode]
        )}
      </div>
    </div>
  );
}

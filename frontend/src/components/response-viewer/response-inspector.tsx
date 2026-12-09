"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";

import { CopyButton } from "@/components/shared/copy-button";
import { ErrorState } from "@/components/shared/states";
import { StatusPill } from "@/components/shared/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Highlight, JsonViewer } from "@/components/response-viewer/json-viewer";
import { ResponseHeaders } from "@/components/response-viewer/response-headers";
import { parseCookies, ResponseCookies } from "@/components/response-viewer/response-cookies";
import { useWorkspace } from "@/features/requests/workspace-context";
import { formatBytes, formatMs } from "@/lib/utils";
import type { SendResult } from "@/types/api";

type ViewMode = "pretty" | "raw";

const TRIGGER_CLASS =
  "flex-none px-3 text-band-secondary hover:text-band-foreground data-active:text-band-foreground after:bg-code-key";

export function ResponseInspector() {
  const { result, sending, errorMessage } = useWorkspace();

  return (
    <section
      aria-label="Response"
      className="flex h-full min-h-0 flex-col bg-band text-band-foreground"
    >
      {sending ? (
        <Loading />
      ) : errorMessage ? (
        <div className="p-4">
          <ErrorState message={errorMessage} className="border-danger/40 bg-danger/10" />
        </div>
      ) : result ? (
        <Result key={`${result.time_ms}-${result.size_bytes}-${result.status_code}`} result={result} />
      ) : (
        <Empty />
      )}
    </section>
  );
}

function Empty() {
  return (
    <div className="flex flex-1 flex-col justify-center p-8">
      <p className="font-serif text-3xl leading-tight text-band-foreground">
        Your response will appear here.
      </p>
      <p className="mt-2 max-w-xs text-sm text-band-secondary">
        Send a request to inspect its output.
      </p>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex flex-1 flex-col gap-3 p-4" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-sm text-band-secondary">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Waiting for the response…
      </div>
      <Skeleton className="h-5 w-1/3 bg-band-surface" />
      <Skeleton className="h-40 w-full bg-band-surface" />
      <Skeleton className="h-5 w-2/3 bg-band-surface" />
    </div>
  );
}

function Result({ result }: { result: SendResult }) {
  const [tab, setTab] = useState("body");
  const cookies = parseCookies(result.headers);
  const headerCount = Object.keys(result.headers).length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-band-border px-4 py-3">
        <StatusPill status={result.status_code} label={result.status_text} />
        <dl className="flex items-center gap-4 font-mono text-xs text-band-secondary">
          <div className="flex gap-1.5">
            <dt className="sr-only">Time</dt>
            <dd>{formatMs(result.time_ms)}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="sr-only">Size</dt>
            <dd>{formatBytes(result.size_bytes)}</dd>
          </div>
        </dl>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1 gap-0">
        <TabsList variant="line" className="h-9 w-full justify-start rounded-none border-b border-band-border px-2">
          <TabsTrigger value="body" className={TRIGGER_CLASS}>
            Body
          </TabsTrigger>
          <TabsTrigger value="headers" className={TRIGGER_CLASS}>
            Headers
            <span className="rounded-full bg-band-surface px-1.5 font-mono text-[10px] leading-4">
              {headerCount}
            </span>
          </TabsTrigger>
          <TabsTrigger value="cookies" className={TRIGGER_CLASS}>
            Cookies
            {cookies.length > 0 ? (
              <span className="rounded-full bg-band-surface px-1.5 font-mono text-[10px] leading-4">
                {cookies.length}
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="body" className="flex min-h-0 flex-col">
          <BodyView result={result} />
        </TabsContent>
        <TabsContent value="headers" className="min-h-0 overflow-auto p-2">
          <ResponseHeaders headers={result.headers} />
        </TabsContent>
        <TabsContent value="cookies" className="min-h-0 overflow-auto p-2">
          <ResponseCookies cookies={cookies} />
        </TabsContent>
      </Tabs>
    </>
  );
}

function countMatches(text: string, query: string): number {
  if (!query) return 0;
  const haystack = text.toLowerCase();
  let count = 0;
  let index = haystack.indexOf(query);
  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(query, index + query.length);
  }
  return count;
}

function BodyView({ result }: { result: SendResult }) {
  const [mode, setMode] = useState<ViewMode>("pretty");
  const [search, setSearch] = useState("");
  const isJson = result.body_type === "json";
  const query = search.trim().toLowerCase();

  const rawText = isJson ? JSON.stringify(result.body) : result.formatted_body;
  const displayed = mode === "raw" ? rawText : result.formatted_body;
  const matches = countMatches(displayed, query);
  const isEmptyBody = result.size_bytes === 0;

  return (
    <>
      <div className="flex items-center gap-2 border-b border-band-border px-3 py-2">
        {isJson ? (
          <div role="group" aria-label="Body format" className="flex rounded-md bg-band-surface p-0.5">
            {(["pretty", "raw"] as const).map((option) => (
              <Button
                key={option}
                size="xs"
                variant="ghost"
                aria-pressed={mode === option}
                onClick={() => setMode(option)}
                className={
                  mode === option
                    ? "bg-band text-band-foreground hover:bg-band hover:text-band-foreground"
                    : "text-band-secondary hover:bg-transparent hover:text-band-foreground"
                }
              >
                {option === "pretty" ? "Pretty" : "Raw"}
              </Button>
            ))}
          </div>
        ) : (
          <span className="font-mono text-xs text-band-secondary">text</span>
        )}

        <div className="relative ml-auto w-44 max-w-full">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-band-secondary"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search response"
            aria-label="Search within response"
            className="h-7 border-band-border bg-band-surface pl-7 text-xs text-band-foreground placeholder:text-band-secondary/70"
          />
        </div>
        {query ? (
          <span className="font-mono text-[11px] whitespace-nowrap text-band-secondary" aria-live="polite">
            {matches} {matches === 1 ? "match" : "matches"}
          </span>
        ) : null}
        <CopyButton
          text={displayed}
          label={isJson ? "Copy JSON" : "Copy body"}
          className="text-band-secondary hover:bg-band-surface hover:text-band-foreground"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3">
        {isEmptyBody ? (
          <p className="text-sm text-band-secondary">This response has no body.</p>
        ) : isJson && mode === "pretty" ? (
          <JsonViewer value={result.body} query={query} />
        ) : (
          <pre className="font-mono text-[13px] leading-6 break-words whitespace-pre-wrap text-band-foreground">
            <Highlight text={displayed} query={query} />
          </pre>
        )}
      </div>
    </>
  );
}

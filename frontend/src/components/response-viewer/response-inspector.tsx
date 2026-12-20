"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";

import { CopyButton } from "@/components/shared/copy-button";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Highlight, JsonViewer } from "@/components/response-viewer/json-viewer";
import { ResponseHeaders } from "@/components/response-viewer/response-headers";
import { parseCookies, ResponseCookies } from "@/components/response-viewer/response-cookies";
import { useHistory } from "@/features/history/hooks";
import { useWorkspace } from "@/features/requests/workspace-context";
import { cn, formatBytes, formatMs } from "@/lib/utils";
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
      <p className="font-display text-3xl leading-tight text-band-foreground">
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
      <ReceiptBand result={result} />

      <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1 gap-0">
        <TabsList variant="line" className="h-9 w-full justify-start rounded-none border-b border-band-border px-2">
          <TabsTrigger value="body" className={TRIGGER_CLASS}>
            Body
          </TabsTrigger>
          <TabsTrigger value="headers" className={TRIGGER_CLASS}>
            Headers
            <span className="rounded-full bg-band-surface px-1.5 text-[11px] leading-4 tabular-nums">
              {headerCount}
            </span>
          </TabsTrigger>
          <TabsTrigger value="cookies" className={TRIGGER_CLASS}>
            Cookies
            {cookies.length > 0 ? (
              <span className="rounded-full bg-band-surface px-1.5 text-[11px] leading-4 tabular-nums">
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

const NUMERAL_TONE = {
  ok: "text-status-ok-dark",
  redirect: "text-status-redirect-dark",
  client: "text-status-client-dark",
  server: "text-status-server-dark",
} as const;

function statusClass(status: number | null): keyof typeof NUMERAL_TONE {
  if (status !== null && status >= 500) return "server";
  if (status !== null && status >= 400) return "client";
  if (status !== null && status >= 300) return "redirect";
  return "ok";
}

/** The response, printed once when it arrives: status numeral, timing and size. */
function ReceiptBand({ result }: { result: SendResult }) {
  return (
    <div className="animate-print border-b border-band-border px-5 pt-4 pb-3">
      <div className="flex items-end justify-between gap-4">
        <p className="flex items-baseline gap-2.5">
          <span
            className={cn(
              "font-display text-4xl leading-none tabular-nums",
              NUMERAL_TONE[statusClass(result.status_code)],
            )}
          >
            {result.status_code}
          </span>
          <span className="text-base text-band-foreground">{result.status_text}</span>
        </p>
        <dl className="flex gap-6 text-right">
          <div className="flex flex-col">
            <dt className="order-2 text-xs text-band-secondary">Time</dt>
            <dd className="order-1 font-display text-xl leading-none tabular-nums">
              {formatMs(result.time_ms)}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="order-2 text-xs text-band-secondary">Size</dt>
            <dd className="order-1 font-display text-xl leading-none tabular-nums">
              {formatBytes(result.size_bytes)}
            </dd>
          </div>
        </dl>
      </div>
      <LatencyStrip />
    </div>
  );
}

const STRIP_LENGTH = 24;

/** Response time of your most recent requests; the newest bar is the brightest. */
function LatencyStrip() {
  const history = useHistory();
  const entries = (history.data ?? [])
    .filter((entry) => entry.time_ms !== null)
    .slice(0, STRIP_LENGTH)
    .reverse();
  if (entries.length < 2) return null;

  const slowest = Math.max(...entries.map((entry) => entry.time_ms ?? 0), 1);
  const newest = entries[entries.length - 1];

  return (
    <figure className="mt-3">
      <div
        role="img"
        aria-label={`Response time of your last ${entries.length} requests. The newest took ${formatMs(newest.time_ms ?? 0)}.`}
        className="flex h-8 items-end gap-1"
      >
        {entries.map((entry, index) => {
          const failed = entry.status_code === null || entry.status_code >= 400;
          return (
            <span
              key={entry.id}
              style={{ height: `${Math.max(10, ((entry.time_ms ?? 0) / slowest) * 100)}%` }}
              className={cn(
                "w-2 rounded-[2px]",
                index === entries.length - 1
                  ? "bg-band-foreground"
                  : failed
                    ? "bg-status-server-dark/80"
                    : "bg-code-key/55",
              )}
            />
          );
        })}
      </div>
      <figcaption className="mt-1.5 text-xs text-band-secondary">
        Response time, your last {entries.length} requests
      </figcaption>
    </figure>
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

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { MethodTag, StatusPill } from "@/components/shared/badges";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { IconButton } from "@/components/shared/icon-button";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useClearHistory, useHistory } from "@/features/history/hooks";
import { useWorkspace } from "@/features/requests/workspace-context";
import { cn, formatMs, formatRelative, formatTimestamp } from "@/lib/utils";
import { HTTP_METHODS, type HistoryEntry } from "@/types/api";

const HEAD = "h-9 font-mono text-[10px] font-normal tracking-[0.14em] text-subtle uppercase";
const ALL = "all";
const STATUS_FILTERS = [
  { value: ALL, label: "Any status" },
  { value: "2", label: "2xx Success" },
  { value: "3", label: "3xx Redirect" },
  { value: "4", label: "4xx Client error" },
  { value: "5", label: "5xx Server error" },
  { value: "none", label: "No response" },
] as const;

function matchesStatus(entry: HistoryEntry, filter: string): boolean {
  if (filter === ALL) return true;
  if (filter === "none") return entry.status_code === null;
  return entry.status_code !== null && String(entry.status_code).startsWith(filter);
}

export function HistoryView() {
  const router = useRouter();
  const { rerun } = useWorkspace();
  const history = useHistory();
  const clear = useClearHistory();

  const [search, setSearch] = useState("");
  const [method, setMethod] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const entries = history.data ?? [];
  const query = search.trim().toLowerCase();
  const filtered = entries.filter(
    (entry) =>
      (!query || entry.url.toLowerCase().includes(query)) &&
      (method === ALL || entry.method.toUpperCase() === method) &&
      matchesStatus(entry, status),
  );

  function handleRerun(entry: HistoryEntry) {
    rerun(entry);
    router.push("/workspace");
    toast.info("Re-running with the method and URL only. History does not keep headers or bodies.");
  }

  function confirmClear() {
    clear.mutate(undefined, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success("History cleared.");
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-6 pb-5 md:px-6">
        <div>
          <h1 className="font-serif text-3xl leading-tight">Request history</h1>
          <p className="text-sm text-muted-foreground">
            Method, URL, status and timing of every request you have sent.
          </p>
        </div>
        <Button variant="outline" disabled={entries.length === 0} onClick={() => setConfirmOpen(true)}>
          <Trash2 /> Clear history
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b px-4 pb-4 md:px-6">
        <div className="relative min-w-48 flex-1 sm:max-w-sm">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search URLs"
            aria-label="Search history by URL"
            className="pl-8"
          />
        </div>
        <Select value={method} onValueChange={setMethod}>
          <SelectTrigger aria-label="Filter by method" className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any method</SelectItem>
            {HTTP_METHODS.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filter by status" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-2 md:px-4">
        {history.isPending ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : history.error ? (
          <div className="p-3">
            <ErrorState message={history.error.message} onRetry={() => void history.refetch()} />
          </div>
        ) : entries.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No requests yet"
              description="Requests you send from the workspace are recorded here."
              action={
                <Button onClick={() => router.push("/workspace")}>Open the workspace</Button>
              }
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState title="Nothing matches" description="Try a different search or filter." />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className={cn(HEAD, "w-16")}>Method</TableHead>
                <TableHead className={HEAD}>URL</TableHead>
                <TableHead className={cn(HEAD, "w-24")}>Status</TableHead>
                <TableHead className={cn(HEAD, "w-24 text-right")}>Time</TableHead>
                <TableHead className={cn(HEAD, "hidden w-40 sm:table-cell")}>When</TableHead>
                <TableHead className={cn(HEAD, "w-10")}>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <MethodTag method={entry.method} />
                  </TableCell>
                  <TableCell className="max-w-0 truncate font-mono text-xs" title={entry.url}>
                    {entry.url}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={entry.status_code} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    {entry.time_ms === null ? "—" : formatMs(entry.time_ms)}
                  </TableCell>
                  <TableCell
                    className="hidden text-xs text-muted-foreground sm:table-cell"
                    title={formatTimestamp(entry.created_at)}
                  >
                    {formatRelative(entry.created_at)}
                  </TableCell>
                  <TableCell>
                    <IconButton label="Re-run request" onClick={() => handleRerun(entry)}>
                      <RotateCw />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmClear}
        loading={clear.isPending}
        confirmLabel="Clear history"
        title="Clear all history?"
        description={`All ${entries.length} recorded requests will be deleted. Saved requests are not affected.`}
      />
    </div>
  );
}

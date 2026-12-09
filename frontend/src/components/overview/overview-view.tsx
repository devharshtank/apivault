"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";

import { MethodTag, StatusPill } from "@/components/shared/badges";
import { EmptyState, ErrorState, SectionLabel } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCollections } from "@/features/collections/hooks";
import { useActiveEnvironment } from "@/features/environments/hooks";
import { useHistory } from "@/features/history/hooks";
import { useSavedRequests } from "@/features/requests/hooks";
import { useWorkspace } from "@/features/requests/workspace-context";
import { formatMs, formatRelative } from "@/lib/utils";

const RECENT = 5;
const TIMELINE = 8;

export function OverviewView() {
  const router = useRouter();
  const workspace = useWorkspace();
  const history = useHistory();
  const saved = useSavedRequests();
  const collections = useCollections();
  const { active } = useActiveEnvironment();

  const recentSaved = [...(saved.data ?? [])].sort((a, b) => b.id - a.id).slice(0, RECENT);
  const requestCounts = new Map<number, number>();
  for (const request of saved.data ?? []) {
    if (request.collection_id !== null) {
      requestCounts.set(request.collection_id, (requestCounts.get(request.collection_id) ?? 0) + 1);
    }
  }

  function startRequest() {
    workspace.newDraft();
    router.push("/workspace");
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-8 md:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-6">
          <div>
            <SectionLabel>Overview</SectionLabel>
            <h1 className="mt-1 font-serif text-4xl leading-tight md:text-5xl">
              Test APIs. Understand them.
              <br />
              <span className="text-muted-foreground">Document them.</span>
            </h1>
          </div>
          <Button size="lg" onClick={startRequest}>
            <Plus /> New request
          </Button>
        </header>

        <div className="mt-8 grid gap-10 md:grid-cols-[1fr_20rem]">
          <div className="space-y-10">
            <Section title="Recent requests" href="/history" linkLabel="All history">
              {history.isPending ? (
                <ListSkeleton />
              ) : history.error ? (
                <ErrorState message={history.error.message} onRetry={() => void history.refetch()} />
              ) : history.data.length === 0 ? (
                <EmptyState
                  title="Nothing sent yet"
                  description="Send your first request and it will show up here."
                />
              ) : (
                <ul className="divide-y">
                  {history.data.slice(0, RECENT).map((entry) => (
                    <li key={entry.id} className="flex items-center gap-3 py-2">
                      <MethodTag method={entry.method} />
                      <span className="min-w-0 flex-1 truncate font-mono text-xs" title={entry.url}>
                        {entry.url}
                      </span>
                      <StatusPill status={entry.status_code} />
                      <span className="hidden w-16 text-right font-mono text-xs text-muted-foreground sm:block">
                        {entry.time_ms === null ? "—" : formatMs(entry.time_ms)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Saved requests">
              {saved.isPending ? (
                <ListSkeleton />
              ) : saved.error ? (
                <ErrorState message={saved.error.message} onRetry={() => void saved.refetch()} />
              ) : recentSaved.length === 0 ? (
                <EmptyState
                  title="No saved requests"
                  description="Save a request from the workspace to keep it here."
                />
              ) : (
                <ul className="divide-y">
                  {recentSaved.map((request) => (
                    <li key={request.id}>
                      <button
                        type="button"
                        onClick={() => {
                          workspace.loadSaved(request);
                          router.push("/workspace");
                        }}
                        className="flex w-full items-center gap-3 rounded py-2 text-left hover:bg-muted/60"
                      >
                        <MethodTag method={request.method} />
                        <span className="min-w-0 flex-1 truncate text-sm">{request.name}</span>
                        <span className="hidden max-w-[40%] truncate font-mono text-xs text-subtle sm:block">
                          {request.url}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Collections">
              {collections.isPending ? (
                <ListSkeleton />
              ) : collections.error ? (
                <ErrorState message={collections.error.message} onRetry={() => void collections.refetch()} />
              ) : collections.data.length === 0 ? (
                <EmptyState
                  title="No collections"
                  description="Use the folder button in the sidebar to create one."
                />
              ) : (
                <ul className="divide-y">
                  {collections.data.map((collection) => (
                    <li key={collection.id} className="flex items-baseline justify-between py-2">
                      <span className="text-sm">{collection.name}</span>
                      <span className="font-mono text-xs text-subtle">
                        {requestCounts.get(collection.id) ?? 0}{" "}
                        {requestCounts.get(collection.id) === 1 ? "request" : "requests"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <aside className="space-y-10">
            <section aria-label="Active environment">
              <SectionLabel>Active environment</SectionLabel>
              {active ? (
                <div className="mt-2">
                  <p className="font-serif text-2xl">{active.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {Object.keys(active.variables).length} variables
                  </p>
                </div>
              ) : (
                <EmptyState
                  title="None selected"
                  description="Pick an environment in the header to substitute {{variables}}."
                  action={
                    <Button asChild variant="outline" size="sm">
                      <Link href="/environments">Manage environments</Link>
                    </Button>
                  }
                />
              )}
            </section>

            <section aria-label="Activity">
              <SectionLabel>Activity</SectionLabel>
              {history.isPending ? (
                <ListSkeleton />
              ) : history.error || history.data.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No activity yet.</p>
              ) : (
                <ol className="relative mt-3 space-y-4 border-l pl-4">
                  {history.data.slice(0, TIMELINE).map((entry) => (
                    <li key={entry.id} className="relative">
                      <span
                        aria-hidden
                        className="absolute top-1.5 -left-[1.28rem] size-2 rounded-full border border-surface bg-border-strong"
                      />
                      <p className="text-sm">
                        <span className="font-mono text-xs font-semibold">{entry.method}</span>{" "}
                        <span className="text-muted-foreground">
                          returned {entry.status_code ?? "no response"}
                        </span>
                      </p>
                      <p className="truncate font-mono text-[11px] text-subtle" title={entry.url}>
                        {entry.url}
                      </p>
                      <p className="text-[11px] text-subtle">{formatRelative(entry.created_at)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title}>
      <div className="mb-2 flex items-baseline justify-between">
        <SectionLabel>{title}</SectionLabel>
        {href ? (
          <Link
            href={href}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            {linkLabel} <ArrowRight className="size-3" aria-hidden />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2 py-1">
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-6 w-5/6" />
      <Skeleton className="h-6 w-2/3" />
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, FilePlus2, FolderPlus, Trash2 } from "lucide-react";

import { MethodTag } from "@/components/shared/badges";
import { IconButton } from "@/components/shared/icon-button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState, SectionLabel } from "@/components/shared/states";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useCollections, useCreateCollection, useDeleteCollection } from "@/features/collections/hooks";
import { useDeleteSavedRequest, useSavedRequests } from "@/features/requests/hooks";
import { useWorkspace } from "@/features/requests/workspace-context";
import { cn } from "@/lib/utils";
import type { SavedRequest } from "@/types/api";

const UNFILED = "unfiled";
type GroupKey = number | typeof UNFILED;

type PendingDelete =
  | { kind: "collection"; id: number; name: string; requestCount: number }
  | { kind: "request"; id: number; name: string }
  | null;

export function CollectionTree({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const workspace = useWorkspace();
  const collections = useCollections();
  const saved = useSavedRequests();
  const createCollection = useCreateCollection();
  const deleteCollection = useDeleteCollection();
  const deleteRequest = useDeleteSavedRequest();

  const [collapsed, setCollapsed] = useState<ReadonlySet<GroupKey>>(new Set());
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [pending, setPending] = useState<PendingDelete>(null);

  const requestsByGroup = new Map<GroupKey, SavedRequest[]>();
  for (const request of saved.data ?? []) {
    const key = request.collection_id ?? UNFILED;
    requestsByGroup.set(key, [...(requestsByGroup.get(key) ?? []), request]);
  }

  function toggle(key: GroupKey) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function open(request: SavedRequest) {
    workspace.loadSaved(request);
    router.push("/workspace");
    onNavigate?.();
  }

  function startNewRequest() {
    workspace.newDraft();
    router.push("/workspace");
    onNavigate?.();
  }

  function submitCollection() {
    const name = newName.trim();
    if (!name) return;
    createCollection.mutate(
      { name },
      {
        onSuccess: () => {
          setNewName("");
          setCreating(false);
          toast.success(`Created collection “${name}”.`);
        },
        onError: (error) => toast.error(error.message),
      },
    );
  }

  function confirmDelete() {
    if (!pending) return;
    const target = pending;
    const handlers = {
      onSuccess: () => {
        setPending(null);
        toast.success(`Deleted “${target.name}”.`);
      },
      onError: (error: Error) => toast.error(error.message),
    };
    if (target.kind === "collection") deleteCollection.mutate(target.id, handlers);
    else deleteRequest.mutate(target.id, handlers);
  }

  const unfiled = requestsByGroup.get(UNFILED) ?? [];
  const isLoading = collections.isPending || saved.isPending;
  const error = collections.error ?? saved.error;
  const isEmpty = !isLoading && !error && !collections.data?.length && !unfiled.length;

  return (
    <section aria-label="Collections" className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-3 pt-3 pb-1">
        <SectionLabel tone="chrome">Collections</SectionLabel>
        <div className="flex gap-0.5">
          <IconButton label="New request" onClick={startNewRequest} className="text-chrome-muted hover:bg-white/15 hover:text-chrome-foreground">
            <FilePlus2 className="size-3.5" />
          </IconButton>
          <IconButton
            label="New collection"
            onClick={() => setCreating((value) => !value)}
            className="text-chrome-muted hover:bg-white/15 hover:text-chrome-foreground"
          >
            <FolderPlus className="size-3.5" />
          </IconButton>
        </div>
      </div>

      {creating ? (
        <form
          className="px-3 pb-2"
          onSubmit={(event) => {
            event.preventDefault();
            submitCollection();
          }}
        >
          <input
            autoFocus
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && setCreating(false)}
            maxLength={100}
            placeholder="Collection name, then Enter"
            aria-label="New collection name"
            disabled={createCollection.isPending}
            className="h-8 w-full rounded-md border border-white/30 bg-white/10 px-2 text-sm text-chrome-foreground placeholder:text-chrome-muted focus:border-highlight focus:outline-none"
          />
        </form>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-3">
        {isLoading ? (
          <div className="space-y-2 px-2 pt-2">
            <Skeleton className="h-5 w-3/4 bg-white/15" />
            <Skeleton className="h-5 w-1/2 bg-white/15" />
            <Skeleton className="h-5 w-2/3 bg-white/15" />
          </div>
        ) : error ? (
          <ErrorState
            className="m-1.5 bg-surface"
            message={error.message}
            onRetry={() => {
              void collections.refetch();
              void saved.refetch();
            }}
          />
        ) : isEmpty ? (
          <EmptyState
            tone="chrome"
            title="Nothing saved yet"
            description="Create a collection, then save a request into it."
          />
        ) : (
          <ul className="space-y-0.5">
            {collections.data?.map((collection) => {
              const requests = requestsByGroup.get(collection.id) ?? [];
              return (
                <Group
                  key={collection.id}
                  label={collection.name}
                  count={requests.length}
                  expanded={!collapsed.has(collection.id)}
                  onToggle={() => toggle(collection.id)}
                  onDelete={() =>
                    setPending({
                      kind: "collection",
                      id: collection.id,
                      name: collection.name,
                      requestCount: requests.length,
                    })
                  }
                >
                  {requests.map((request) => (
                    <RequestRow
                      key={request.id}
                      request={request}
                      active={workspace.draft.savedId === request.id}
                      onOpen={() => open(request)}
                      onDelete={() =>
                        setPending({ kind: "request", id: request.id, name: request.name })
                      }
                    />
                  ))}
                  {requests.length === 0 ? (
                    <li className="px-2 py-1 text-xs text-chrome-muted/80">No requests yet</li>
                  ) : null}
                </Group>
              );
            })}
            {unfiled.length > 0 ? (
              <Group
                label="Unfiled"
                count={unfiled.length}
                expanded={!collapsed.has(UNFILED)}
                onToggle={() => toggle(UNFILED)}
              >
                {unfiled.map((request) => (
                  <RequestRow
                    key={request.id}
                    request={request}
                    active={workspace.draft.savedId === request.id}
                    onOpen={() => open(request)}
                    onDelete={() =>
                      setPending({ kind: "request", id: request.id, name: request.name })
                    }
                  />
                ))}
              </Group>
            ) : null}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={confirmDelete}
        loading={deleteCollection.isPending || deleteRequest.isPending}
        confirmLabel="Delete"
        title={pending?.kind === "collection" ? "Delete collection?" : "Delete request?"}
        description={
          pending?.kind === "collection"
            ? `“${pending.name}” will be deleted${
                pending.requestCount > 0
                  ? ` together with its ${pending.requestCount} saved request${pending.requestCount === 1 ? "" : "s"}`
                  : ""
              }. This cannot be undone.`
            : `“${pending?.name ?? ""}” will be deleted. This cannot be undone.`
        }
      />
    </section>
  );
}

function Group({
  label,
  count,
  expanded,
  onToggle,
  onDelete,
  children,
}: {
  label: string;
  count: number;
  expanded: boolean;
  onToggle: () => void;
  onDelete?: () => void;
  children: React.ReactNode;
}) {
  return (
    <li>
      <div className="group/row flex items-center rounded-md hover:bg-white/10">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1.5 text-left text-sm font-medium text-chrome-foreground"
        >
          <ChevronRight
            aria-hidden
            className={cn("size-3.5 shrink-0 text-chrome-muted transition-transform duration-150", expanded && "rotate-90")}
          />
          <span className="truncate">{label}</span>
          <span className="ml-auto text-xs text-chrome-muted">{count}</span>
        </button>
        {onDelete ? (
          <IconButton
            label={`Delete collection ${label}`}
            onClick={onDelete}
            className="mr-1 text-chrome-muted opacity-0 transition-opacity hover:bg-white/15 hover:text-chrome-foreground group-focus-within/row:opacity-100 group-hover/row:opacity-100"
          >
            <Trash2 className="size-3.5" />
          </IconButton>
        ) : null}
      </div>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-150 ease-out",
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <ul className="min-h-0 overflow-hidden pl-3" inert={!expanded}>
          {children}
        </ul>
      </div>
    </li>
  );
}

function RequestRow({
  request,
  active,
  onOpen,
  onDelete,
}: {
  request: SavedRequest;
  active: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="group/row relative flex items-center rounded-md hover:bg-white/10">
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[13px]",
          active
            ? "bg-white/15 text-chrome-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-highlight before:content-['']"
            : "text-chrome-muted hover:text-chrome-foreground",
        )}
      >
        <MethodTag method={request.method} onDark />
        <span className="truncate">{request.name}</span>
      </button>
      <IconButton
        label={`Delete request ${request.name}`}
        onClick={onDelete}
        className="mr-1 text-chrome-muted opacity-0 transition-opacity hover:bg-white/15 hover:text-chrome-foreground group-focus-within/row:opacity-100 group-hover/row:opacity-100"
      >
        <Trash2 className="size-3.5" />
      </IconButton>
    </li>
  );
}

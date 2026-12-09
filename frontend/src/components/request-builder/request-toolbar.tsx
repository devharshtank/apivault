"use client";

import { useEffect, useState } from "react";
import { Save, SendHorizontal } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCollections } from "@/features/collections/hooks";
import { buildSavedInput, DraftError } from "@/features/requests/draft";
import { useCreateSavedRequest, useUpdateSavedRequest } from "@/features/requests/hooks";
import { useWorkspace } from "@/features/requests/workspace-context";
import { methodTextClass } from "@/lib/methods";
import { cn } from "@/lib/utils";
import { HTTP_METHODS, type HttpMethod } from "@/types/api";

const UNFILED = "unfiled";

function suggestName(url: string): string {
  try {
    const { pathname, hostname } = new URL(url);
    return pathname !== "/" ? pathname : hostname;
  } catch {
    return "";
  }
}

export function RequestToolbar() {
  const { draft, patchDraft, send, sending } = useWorkspace();
  const collections = useCollections();
  const create = useCreateSavedRequest();
  const update = useUpdateSavedRequest();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [collectionId, setCollectionId] = useState<number | null>(null);

  const saving = create.isPending || update.isPending;

  function save() {
    if (draft.savedId !== null) {
      try {
        const input = buildSavedInput({ ...draft, name: draft.name || "Untitled" });
        update.mutate(
          { id: draft.savedId, input },
          {
            onSuccess: () => toast.success(`Saved “${input.name}”.`),
            onError: (error) => toast.error(error.message),
          },
        );
      } catch (error) {
        if (error instanceof DraftError) toast.error(error.message);
        else throw error;
      }
      return;
    }
    if (!draft.url.trim()) {
      toast.error("Enter a URL before saving.");
      return;
    }
    setName(draft.name || suggestName(draft.url));
    setCollectionId(draft.collectionId);
    setDialogOpen(true);
  }

  function confirmSave() {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      const input = buildSavedInput({ ...draft, name: trimmed, collectionId });
      create.mutate(input, {
        onSuccess: (saved) => {
          patchDraft({ savedId: saved.id, name: saved.name, collectionId: saved.collection_id });
          setDialogOpen(false);
          toast.success(`Saved “${saved.name}”.`);
        },
        onError: (error) => toast.error(error.message),
      });
    } catch (error) {
      if (error instanceof DraftError) toast.error(error.message);
      else throw error;
    }
  }

  // Window-level shortcuts: Cmd/Ctrl+Enter sends, Cmd/Ctrl+S saves.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key === "Enter") {
        event.preventDefault();
        send();
      } else if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        save();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="relative">
      <form
        className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <div className="flex h-11 min-w-0 flex-1 basis-full items-stretch overflow-hidden rounded-lg border border-input bg-surface focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25 sm:basis-auto">
          <Select
            value={draft.method}
            onValueChange={(method) => patchDraft({ method: method as HttpMethod })}
          >
            <SelectTrigger
              aria-label="HTTP method"
              className={cn(
                "w-28 shrink-0 rounded-none border-0 border-r bg-muted px-3 font-mono text-sm font-semibold shadow-none focus-visible:ring-0 data-[size=default]:h-full",
                methodTextClass(draft.method),
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {HTTP_METHODS.map((method) => (
                <SelectItem key={method} value={method} className="font-mono font-semibold">
                  <span className={methodTextClass(method)}>{method}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={draft.url}
            onChange={(event) => patchDraft({ url: event.target.value })}
            placeholder="https://api.example.com/users or {{base_url}}/users"
            aria-label="Request URL"
            spellCheck={false}
            autoComplete="off"
            className="h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 font-mono text-sm shadow-none placeholder:font-sans focus-visible:ring-0 md:text-sm"
          />
        </div>

        <Button type="submit" size="lg" disabled={sending} className="h-11 flex-1 px-5 sm:flex-none" title="Send (⌘↵)">
          <SendHorizontal aria-hidden />
          {sending ? "Sending…" : "Send"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={save}
          disabled={saving}
          className="h-11"
          title="Save (⌘S)"
        >
          <Save aria-hidden />
          <span className="hidden sm:inline">Save</span>
          <span className="sr-only sm:hidden">Save request</span>
        </Button>
      </form>

      {sending ? (
        <div
          role="progressbar"
          aria-label="Sending request"
          className="absolute inset-x-0 -bottom-2 h-0.5 overflow-hidden rounded bg-primary-soft"
        >
          <div className="h-full w-1/3 animate-progress rounded bg-primary" />
        </div>
      ) : null}

      <p className="mt-2.5 hidden items-center gap-3 text-xs text-subtle sm:flex">
        <span className="flex items-center gap-1">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>↵</Kbd>
          </KbdGroup>
          send
        </span>
        <span className="flex items-center gap-1">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>S</Kbd>
          </KbdGroup>
          save
        </span>
        {draft.savedId !== null ? (
          <span className="text-muted-foreground">Editing “{draft.name}”</span>
        ) : null}
      </p>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-normal">Save request</DialogTitle>
            <DialogDescription>Choose a name and where to keep it.</DialogDescription>
          </DialogHeader>
          <form
            id="save-request-form"
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              confirmSave();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="save-name">Name</Label>
              <Input
                id="save-name"
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="save-collection">Collection</Label>
              <Select
                value={collectionId === null ? UNFILED : String(collectionId)}
                onValueChange={(value) => setCollectionId(value === UNFILED ? null : Number(value))}
              >
                <SelectTrigger id="save-collection" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNFILED}>Unfiled</SelectItem>
                  {collections.data?.map((collection) => (
                    <SelectItem key={collection.id} value={String(collection.id)}>
                      {collection.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="save-request-form" disabled={!name.trim() || create.isPending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

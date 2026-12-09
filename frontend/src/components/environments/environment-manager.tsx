"use client";

import { useState } from "react";
import { Eye, EyeOff, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { CopyButton } from "@/components/shared/copy-button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { IconButton } from "@/components/shared/icon-button";
import { EmptyState, ErrorState, SectionLabel } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateEnvironment,
  useDeleteEnvironment,
  useEnvironments,
  useUpdateEnvironment,
} from "@/features/environments/hooks";
import { emptyRow, rowsFromMap, rowsToMap, type KeyValueRow } from "@/features/requests/draft";
import { cn } from "@/lib/utils";
import type { Environment } from "@/types/api";

const SENSITIVE_KEY = /key|token|secret|password|passwd|auth|credential/i;

export function EnvironmentManager() {
  const environments = useEnvironments();
  const create = useCreateEnvironment();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newName, setNewName] = useState("");

  const list = environments.data ?? [];
  const selected = list.find((environment) => environment.id === selectedId) ?? list[0] ?? null;

  function submitNew() {
    const name = newName.trim();
    if (!name) return;
    create.mutate(
      { name, variables: {} },
      {
        onSuccess: (created) => {
          setNewName("");
          setSelectedId(created.id);
          toast.success(`Created environment “${created.name}”.`);
        },
        onError: (error) => toast.error(error.message),
      },
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside aria-label="Environments" className="flex shrink-0 flex-col border-b md:w-64 md:border-r md:border-b-0">
        <div className="px-4 pt-4 pb-2">
          <SectionLabel>Environments</SectionLabel>
        </div>

        <form
          className="flex gap-1.5 px-4 pb-3"
          onSubmit={(event) => {
            event.preventDefault();
            submitNew();
          }}
        >
          <Input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="New environment"
            aria-label="New environment name"
            maxLength={100}
          />
          <Button type="submit" size="icon" disabled={!newName.trim() || create.isPending} aria-label="Create environment">
            <Plus />
          </Button>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {environments.isPending ? (
            <div className="space-y-2 px-2">
              <Skeleton className="h-7 w-full" />
              <Skeleton className="h-7 w-2/3" />
            </div>
          ) : environments.error ? (
            <ErrorState message={environments.error.message} onRetry={() => void environments.refetch()} />
          ) : list.length === 0 ? (
            <EmptyState title="No environments yet" description="Create one to reuse base URLs and tokens." />
          ) : (
            <ul>
              {list.map((environment) => (
                <li key={environment.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(environment.id)}
                    aria-current={selected?.id === environment.id ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                      selected?.id === environment.id
                        ? "bg-primary-soft font-medium"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span className="truncate">{environment.name}</span>
                    <span className="font-mono text-[10px] text-subtle">
                      {Object.keys(environment.variables).length}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <div className="min-w-0 flex-1 overflow-y-auto">
        {selected ? (
          <EnvironmentEditor key={selected.id} environment={selected} />
        ) : (
          <div className="p-6">
            <EmptyState
              title="Select or create an environment"
              description="Variables defined here replace {{name}} in a request's URL, headers and params."
            />
          </div>
        )}
      </div>
    </div>
  );
}

function EnvironmentEditor({ environment }: { environment: Environment }) {
  const update = useUpdateEnvironment();
  const remove = useDeleteEnvironment();

  const [name, setName] = useState(environment.name);
  const [rows, setRows] = useState<KeyValueRow[]>(() => rowsFromMap(environment.variables));
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const variables = rowsToMap(rows);
  const dirty =
    name.trim() !== environment.name ||
    JSON.stringify(variables) !== JSON.stringify(environment.variables);

  function updateRow(id: number, patch: Partial<KeyValueRow>) {
    setRows((current) => {
      const next = current.map((row) => (row.id === id ? { ...row, ...patch } : row));
      const last = next[next.length - 1];
      return last && !last.key && !last.value ? next : [...next, emptyRow()];
    });
  }

  function removeRow(id: number) {
    setRows((current) => {
      const next = current.filter((row) => row.id !== id);
      return next.length ? next : [emptyRow()];
    });
  }

  function toggleReveal(id: number) {
    setRevealed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function save() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("An environment needs a name.");
      return;
    }
    update.mutate(
      { id: environment.id, input: { name: trimmed, variables } },
      {
        onSuccess: () => toast.success(`Saved “${trimmed}”.`),
        onError: (error) => toast.error(error.message),
      },
    );
  }

  function confirmDelete() {
    remove.mutate(environment.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(`Deleted “${environment.name}”.`);
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1 space-y-1.5">
          <Label htmlFor="environment-name">Name</Label>
          <Input
            id="environment-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            className="font-serif text-xl md:text-xl"
          />
        </div>
        <Button onClick={save} disabled={!dirty || update.isPending}>
          {update.isPending ? "Saving…" : "Save changes"}
        </Button>
        <IconButton label="Delete environment" onClick={() => setConfirmOpen(true)} className="text-danger">
          <Trash2 />
        </IconButton>
      </div>

      <section aria-label="Variables">
        <div className="mb-2 flex items-baseline justify-between">
          <SectionLabel>Variables</SectionLabel>
          <p className="text-xs text-subtle">
            Use as <code className="font-mono">{"{{name}}"}</code> in the URL, header and param values.
          </p>
        </div>

        <div className="grid grid-cols-[1fr_1.4fr_auto] items-center gap-1 border-b px-1 pb-1.5 font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">
          <span className="pl-2">Variable</span>
          <span className="pl-2">Value</span>
          <span className="w-[4.5rem]" />
        </div>
        <ul>
          {rows.map((row, index) => {
            const blank = !row.key && !row.value;
            const sensitive = SENSITIVE_KEY.test(row.key);
            const hidden = sensitive && !revealed.has(row.id);
            return (
              <li
                key={row.id}
                className="group grid grid-cols-[1fr_1.4fr_auto] items-center gap-1 border-b border-border/60 px-1 py-0.5"
              >
                <Input
                  value={row.key}
                  onChange={(event) => updateRow(row.id, { key: event.target.value })}
                  placeholder="base_url"
                  aria-label={`Variable ${index + 1} name`}
                  spellCheck={false}
                  autoComplete="off"
                  className="h-8 border-transparent bg-transparent font-mono text-[13px] shadow-none hover:border-input"
                />
                <Input
                  type={hidden ? "password" : "text"}
                  value={row.value}
                  onChange={(event) => updateRow(row.id, { value: event.target.value })}
                  placeholder="https://api.example.com"
                  aria-label={`Variable ${index + 1} value`}
                  spellCheck={false}
                  autoComplete="off"
                  className="h-8 border-transparent bg-transparent font-mono text-[13px] shadow-none hover:border-input"
                />
                <div className="flex w-[4.5rem] justify-end">
                  {blank ? null : (
                    <>
                      {sensitive ? (
                        <IconButton
                          label={hidden ? `Reveal ${row.key}` : `Hide ${row.key}`}
                          onClick={() => toggleReveal(row.id)}
                        >
                          {hidden ? <Eye /> : <EyeOff />}
                        </IconButton>
                      ) : (
                        <CopyButton text={`{{${row.key}}}`} label={`Copy {{${row.key}}}`} />
                      )}
                      <IconButton label={`Remove ${row.key || "variable"}`} onClick={() => removeRow(row.id)}>
                        <X />
                      </IconButton>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-subtle">
          Values whose name looks sensitive (key, token, secret, password) are hidden until revealed.
        </p>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        confirmLabel="Delete"
        title="Delete environment?"
        description={`“${environment.name}” and its ${Object.keys(environment.variables).length} variables will be deleted. This cannot be undone.`}
      />
    </div>
  );
}

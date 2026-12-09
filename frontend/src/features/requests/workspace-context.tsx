"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { toast } from "sonner";
import { useActiveEnvironment } from "@/features/environments/hooks";
import type { HistoryEntry, SavedRequest, SendResult } from "@/types/api";
import {
  buildPayload,
  createDraft,
  draftFromHistory,
  draftFromSaved,
  DraftError,
  type RequestDraft,
} from "./draft";
import { useSendRequest } from "./hooks";

interface WorkspaceValue {
  draft: RequestDraft;
  patchDraft: (patch: Partial<RequestDraft>) => void;
  newDraft: () => void;
  loadSaved: (saved: SavedRequest) => void;
  /** Loads method and URL from history and sends it straight away. */
  rerun: (entry: HistoryEntry) => void;
  send: () => void;
  sending: boolean;
  result: SendResult | null;
  errorMessage: string | null;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<RequestDraft>(createDraft);
  const { activeId } = useActiveEnvironment();
  const { mutate, reset, isPending, data, error } = useSendRequest();

  const run = useCallback(
    (target: RequestDraft) => {
      try {
        mutate(buildPayload(target, activeId));
      } catch (caught) {
        if (caught instanceof DraftError) {
          toast.error(caught.message);
          return;
        }
        throw caught;
      }
    },
    [activeId, mutate],
  );

  const value = useMemo<WorkspaceValue>(
    () => ({
      draft,
      patchDraft: (patch) => setDraft((current) => ({ ...current, ...patch })),
      newDraft: () => {
        reset();
        setDraft(createDraft());
      },
      loadSaved: (saved) => {
        reset();
        setDraft(draftFromSaved(saved));
      },
      rerun: (entry) => {
        const next = draftFromHistory(entry);
        setDraft(next);
        run(next);
      },
      send: () => run(draft),
      sending: isPending,
      result: data ?? null,
      errorMessage: error ? error.message : null,
    }),
    [draft, reset, run, isPending, data, error],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return context;
}

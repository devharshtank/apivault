"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useLocalStorage } from "@/hooks/use-local-storage";
import { queryKeys } from "@/lib/query-keys";
import type { EnvironmentInput } from "@/types/api";
import { environmentsApi } from "./api";

export const ACTIVE_ENVIRONMENT_KEY = "apivault.activeEnvironment";

export function useEnvironments() {
  return useQuery({
    queryKey: queryKeys.environments,
    queryFn: environmentsApi.list,
  });
}

export function useCreateEnvironment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: environmentsApi.create,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.environments }),
  });
}

export function useUpdateEnvironment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: EnvironmentInput }) =>
      environmentsApi.update(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.environments }),
  });
}

export function useDeleteEnvironment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: environmentsApi.remove,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.environments }),
  });
}

/**
 * The environment applied to outgoing requests. Persisted locally; resolves to
 * null when the stored id no longer exists (for example after a delete).
 */
export function useActiveEnvironment() {
  const { data: environments } = useEnvironments();
  const [storedId, setStoredId] = useLocalStorage<number | null>(
    ACTIVE_ENVIRONMENT_KEY,
    null,
  );
  const active =
    environments?.find((environment) => environment.id === storedId) ?? null;
  return { active, activeId: active?.id ?? null, setActiveId: setStoredId };
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import type { SavedRequestInput } from "@/types/api";
import { requestsApi, savedRequestsApi } from "./api";

export function useSavedRequests() {
  return useQuery({
    queryKey: queryKeys.savedRequests,
    queryFn: savedRequestsApi.list,
  });
}

export function useCreateSavedRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SavedRequestInput) => savedRequestsApi.create(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.savedRequests }),
  });
}

export function useUpdateSavedRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: SavedRequestInput }) =>
      savedRequestsApi.update(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.savedRequests }),
  });
}

export function useDeleteSavedRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savedRequestsApi.remove,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.savedRequests }),
  });
}

export function useSendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestsApi.send,
    // Every send is recorded in history by the backend, even failed ones.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.history }),
  });
}

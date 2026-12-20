"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { historyApi } from "./api";

export function useHistory() {
  return useQuery({
    queryKey: queryKeys.history,
    queryFn: historyApi.list,
  });
}

export function useClearHistory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: historyApi.clear,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.history }),
  });
}

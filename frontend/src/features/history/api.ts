import { api } from "@/lib/api-client";
import type { HistoryEntry } from "@/types/api";

export const historyApi = {
  list: () => api.get<HistoryEntry[]>("/api/v1/history/"),
  clear: () => api.delete<{ message: string }>("/api/v1/history/"),
};

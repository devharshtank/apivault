import { api } from "@/lib/api-client";
import type {
  SavedRequest,
  SavedRequestInput,
  SendPayload,
  SendResult,
} from "@/types/api";

export const requestsApi = {
  send: (payload: SendPayload) =>
    api.post<SendResult>("/api/v1/requests/send", payload),
};

export const savedRequestsApi = {
  list: () => api.get<SavedRequest[]>("/api/v1/saved-requests/"),
  create: (input: SavedRequestInput) =>
    api.post<SavedRequest>("/api/v1/saved-requests/", input),
  update: (id: number, input: Partial<SavedRequestInput>) =>
    api.put<SavedRequest>(`/api/v1/saved-requests/${id}`, input),
  remove: (id: number) =>
    api.delete<{ message: string }>(`/api/v1/saved-requests/${id}`),
};

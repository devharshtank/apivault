import { api } from "@/lib/api-client";
import type { Collection, CollectionInput } from "@/types/api";

export const collectionsApi = {
  list: () => api.get<Collection[]>("/api/v1/collections/"),
  create: (input: CollectionInput) =>
    api.post<Collection>("/api/v1/collections/", input),
  remove: (id: number) =>
    api.delete<{ message: string }>(`/api/v1/collections/${id}`),
};

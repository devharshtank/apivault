import { api } from "@/lib/api-client";
import type { Environment, EnvironmentInput } from "@/types/api";

export const environmentsApi = {
  list: () => api.get<Environment[]>("/api/v1/environments/"),
  create: (input: EnvironmentInput) =>
    api.post<Environment>("/api/v1/environments/", input),
  update: (id: number, input: EnvironmentInput) =>
    api.put<Environment>(`/api/v1/environments/${id}`, input),
  remove: (id: number) =>
    api.delete<{ message: string }>(`/api/v1/environments/${id}`),
};

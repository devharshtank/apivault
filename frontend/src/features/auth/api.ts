import { api } from "@/lib/api-client";
import type { Credentials, TokenResponse, User } from "@/types/api";

export const authApi = {
  register: (credentials: Credentials) =>
    api.post<User>("/api/v1/auth/register", credentials, { auth: false }),
  login: (credentials: Credentials) =>
    api.post<TokenResponse>("/api/v1/auth/login", credentials, { auth: false }),
  me: () => api.get<User>("/api/v1/auth/me"),
};

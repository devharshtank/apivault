export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

export type StringMap = Record<string, string>;
export type BodyMode = "json" | "text" | "form";

export interface Collection {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}

export interface CollectionInput {
  name: string;
  description?: string | null;
}

export interface SavedRequest {
  id: number;
  name: string;
  method: string;
  url: string;
  headers: StringMap;
  params: StringMap;
  body_mode: BodyMode;
  body: unknown;
  created_at: string;
  collection_id: number | null;
}

export interface SavedRequestInput {
  name: string;
  method: string;
  url: string;
  headers: StringMap;
  params: StringMap;
  body_mode: BodyMode;
  body: unknown;
  collection_id: number | null;
}

export interface Environment {
  id: number;
  name: string;
  variables: StringMap;
  created_at: string;
}

export interface EnvironmentInput {
  name?: string;
  variables?: StringMap;
}

export interface HistoryEntry {
  id: number;
  method: string;
  url: string;
  status_code: number | null;
  time_ms: number | null;
  created_at: string;
}

export interface SendPayload {
  method: HttpMethod;
  url: string;
  environment_id: number | null;
  headers: StringMap;
  params: StringMap;
  body_mode: BodyMode;
  body: unknown;
}

export interface SendResult {
  status_code: number;
  status_text: string;
  success: boolean;
  time_ms: number;
  size_bytes: number;
  body_type: "json" | "text";
  headers: StringMap;
  body: unknown;
  formatted_body: string;
}

export interface User {
  id: number;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

import type {
  BodyMode,
  HistoryEntry,
  HttpMethod,
  SavedRequest,
  SavedRequestInput,
  SendPayload,
  StringMap,
} from "@/types/api";
import { HTTP_METHODS } from "@/types/api";

export interface KeyValueRow {
  id: number;
  key: string;
  value: string;
  enabled: boolean;
}

export interface RequestDraft {
  /** Id of the saved request being edited, or null for an unsaved request. */
  savedId: number | null;
  name: string;
  collectionId: number | null;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  bodyMode: BodyMode;
  /** Text for the json and text modes. */
  bodyText: string;
  /** Fields for the form mode. */
  formRows: KeyValueRow[];
}

export class DraftError extends Error {}

let rowCounter = 0;

export function emptyRow(): KeyValueRow {
  rowCounter += 1;
  return { id: rowCounter, key: "", value: "", enabled: true };
}

export function rowsFromMap(map: StringMap): KeyValueRow[] {
  const rows = Object.entries(map).map(([key, value]) => ({
    ...emptyRow(),
    key,
    value,
  }));
  return [...rows, emptyRow()];
}

/** Enabled rows with a key. Later duplicates overwrite earlier ones. */
export function rowsToMap(rows: KeyValueRow[]): StringMap {
  const map: StringMap = {};
  for (const row of rows) {
    const key = row.key.trim();
    if (row.enabled && key) map[key] = row.value;
  }
  return map;
}

export function createDraft(): RequestDraft {
  return {
    savedId: null,
    name: "",
    collectionId: null,
    method: "GET",
    url: "",
    params: [emptyRow()],
    headers: [emptyRow()],
    bodyMode: "json",
    bodyText: "",
    formRows: [emptyRow()],
  };
}

function toMethod(value: string): HttpMethod {
  const upper = value.toUpperCase();
  return (HTTP_METHODS as readonly string[]).includes(upper)
    ? (upper as HttpMethod)
    : "GET";
}

function bodyFieldsFromSaved(
  saved: SavedRequest,
): Pick<RequestDraft, "bodyMode" | "bodyText" | "formRows"> {
  const bodyMode = saved.body_mode ?? "json";
  const empty = { bodyMode, bodyText: "", formRows: [emptyRow()] };
  if (saved.body === null || saved.body === undefined) return empty;
  if (bodyMode === "form") {
    return { ...empty, formRows: rowsFromMap(saved.body as StringMap) };
  }
  if (bodyMode === "text") return { ...empty, bodyText: String(saved.body) };
  return { ...empty, bodyText: JSON.stringify(saved.body, null, 2) };
}

export function draftFromSaved(saved: SavedRequest): RequestDraft {
  return {
    savedId: saved.id,
    name: saved.name,
    collectionId: saved.collection_id,
    method: toMethod(saved.method),
    url: saved.url,
    params: rowsFromMap(saved.params),
    headers: rowsFromMap(saved.headers),
    ...bodyFieldsFromSaved(saved),
  };
}

/** History keeps only the method and URL, so the rest starts empty. */
export function draftFromHistory(entry: HistoryEntry): RequestDraft {
  return { ...createDraft(), method: toMethod(entry.method), url: entry.url };
}

export function hasBody(draft: RequestDraft): boolean {
  return draft.bodyMode === "form"
    ? Object.keys(rowsToMap(draft.formRows)).length > 0
    : draft.bodyText.trim() !== "";
}

/** Returns the body to send for the draft's mode, or null when it is empty. */
export function parseBody(draft: RequestDraft): unknown {
  if (draft.bodyMode === "form") {
    const fields = rowsToMap(draft.formRows);
    return Object.keys(fields).length > 0 ? fields : null;
  }
  if (draft.bodyMode === "text") {
    return draft.bodyText === "" ? null : draft.bodyText;
  }
  const text = draft.bodyText.trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "invalid JSON";
    throw new DraftError(`Body is not valid JSON: ${reason}`);
  }
}

export function buildPayload(
  draft: RequestDraft,
  environmentId: number | null,
): SendPayload {
  const url = draft.url.trim();
  if (!url) throw new DraftError("Enter a URL before sending.");
  return {
    method: draft.method,
    url,
    environment_id: environmentId,
    headers: rowsToMap(draft.headers),
    params: rowsToMap(draft.params),
    body_mode: draft.bodyMode,
    body: draft.method === "GET" ? null : parseBody(draft),
  };
}

export function buildSavedInput(draft: RequestDraft): SavedRequestInput {
  const url = draft.url.trim();
  if (!url) throw new DraftError("Enter a URL before saving.");
  return {
    name: draft.name.trim(),
    method: draft.method,
    url,
    headers: rowsToMap(draft.headers),
    params: rowsToMap(draft.params),
    body_mode: draft.bodyMode,
    body: parseBody(draft),
    collection_id: draft.collectionId,
  };
}

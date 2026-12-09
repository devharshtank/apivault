export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function baseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new ApiError(
      "NEXT_PUBLIC_API_URL is not set. Copy .env.example to .env.local.",
      0,
    );
  }
  return url.replace(/\/+$/, "");
}

interface ValidationIssue {
  loc?: Array<string | number>;
  msg?: string;
}

async function readErrorMessage(res: Response): Promise<string> {
  const fallback = `Request failed (${res.status} ${res.statusText}).`;
  try {
    const data: unknown = await res.json();
    if (typeof data !== "object" || data === null || !("detail" in data)) {
      return fallback;
    }
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return (detail as ValidationIssue[])
        .map((issue) => {
          const field = (issue.loc ?? []).slice(1).join(".");
          return field ? `${field}: ${issue.msg}` : (issue.msg ?? "Invalid value");
        })
        .join("; ");
    }
    return fallback;
  } catch {
    return fallback;
  }
}

async function request<T>(
  path: string,
  method: string,
  body?: unknown,
): Promise<T> {
  const base = baseUrl();
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Cannot reach the API at ${base}. Check that the backend is running and allows this origin (CORS).`,
      0,
    );
  }

  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res), res.status);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path, "GET"),
  post: <T>(path: string, body?: unknown) => request<T>(path, "POST", body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>(path, "PUT", body),
  delete: <T>(path: string) => request<T>(path, "DELETE"),
};

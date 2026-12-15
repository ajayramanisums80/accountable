// The one fetch function every feature uses. It turns the backend's error
// format into ApiError, and a failed connection into the "server isn't
// running" state that ServerDownBanner shows.

export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  readonly status: number;
  readonly fields: FieldErrors;
  readonly details: Record<string, unknown>;

  constructor(status: number, message: string, fields: FieldErrors = {}, details: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
    this.details = details;
  }
}

export class ServerDownError extends Error {
  constructor() {
    super("Accountable's server isn't running. Start it with npm run dev, then refresh.");
    this.name = "ServerDownError";
  }
}

// A small store for whether the server answered last time.
let serverDown = false;
const listeners = new Set<() => void>();

function setServerDown(value: boolean) {
  if (serverDown === value) return;
  serverDown = value;
  listeners.forEach((listener) => listener());
}

export function isServerDown(): boolean {
  return serverDown;
}

export function subscribeServerDown(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

type Options = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal };

// Sends the request. A failed connection means the server isn't running;
// a request the page cancelled is passed on as it is.
async function send(path: string, { method = "GET", body, signal }: Options): Promise<Response> {
  try {
    return await fetch(path, {
      method,
      signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    setServerDown(true);
    throw new ServerDownError();
  }
}

type ErrorBody = { message?: unknown; fields?: FieldErrors; details?: Record<string, unknown> } | null;

// The backend's error format as an ApiError, with a plain message when the
// answer has none.
function errorFrom(status: number, data: ErrorBody): ApiError {
  const message = typeof data?.message === "string" && data.message ? data.message : "Something went wrong.";
  return new ApiError(status, message, data?.fields ?? {}, data?.details ?? {});
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const response = await send(path, options);
  const isJson = (response.headers.get("content-type") ?? "").includes("application/json");
  // The dev server's proxy answers 5xx without JSON when the backend is down.
  if (response.status >= 500 && !isJson) {
    setServerDown(true);
    throw new ServerDownError();
  }
  setServerDown(false);

  if (response.status === 204) return undefined as T;
  const data = isJson ? await response.json() : null;
  if (!response.ok) throw errorFrom(response.status, data);
  return data as T;
}

// A short message to show for any failed request.
export function errorMessage(err: unknown): string {
  if (err instanceof ServerDownError || err instanceof ApiError) return err.message;
  return "Something went wrong.";
}

type QueryRefresher = {
  invalidateQueries: (filters?: { predicate?: (query: { queryKey: readonly unknown[] }) => boolean }) => Promise<void>;
};

// After any change, refresh every query on the page, so last activity, the
// dashboard and timelines are current. A deleted record's own queries are
// skipped, since asking for them again would only get a 404.
export function refreshAfterChange(queryClient: QueryRefresher, deleted?: { kind: string; id: number }) {
  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      if (queryKey[0] === "delete-impact") return false;
      if (!deleted) return true;
      if (queryKey[0] === deleted.kind && queryKey[1] === deleted.id) return false;
      if (queryKey[0] === "timeline" && queryKey[1] === deleted.kind && queryKey[2] === deleted.id) return false;
      return true;
    },
  });
}

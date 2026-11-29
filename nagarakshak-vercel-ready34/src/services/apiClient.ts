/**
 * Safe API response parsing.
 *
 * A deployment host can answer `/api/*` with an HTML error page (for example
 * "The page couldn't be found") when the Node server is not running or the
 * request is not proxied to it. Calling `res.json()` on that produces the
 * cryptic `Unexpected token 'T', "The page c"... is not valid JSON` error.
 * This helper turns that into a clear, actionable message instead.
 */

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const NON_JSON_MESSAGE =
  'The server returned a non-JSON page for an API request. Make sure the NagaraRakshak Node server is running (npm start) and that /api/* requests are proxied to it.';

export async function readJsonBody<T = any>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const raw = await res.text();

  let data: unknown;
  if (contentType.includes('application/json')) {
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      throw new ApiError(
        res.ok ? NON_JSON_MESSAGE : `Request failed (${res.status}). The error response was not valid JSON.`,
        res.status
      );
    }
  } else {
    // Some proxies omit Content-Type but still return JSON.
    const trimmed = raw.trimStart();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        data = JSON.parse(raw);
      } catch {
        throw new ApiError(res.ok ? NON_JSON_MESSAGE : `Request failed (${res.status}).`, res.status);
      }
    } else {
      throw new ApiError(res.ok ? NON_JSON_MESSAGE : `Request failed (${res.status}): ${res.statusText}`, res.status);
    }
  }

  return data as T;
}

export async function readApiJson<T = any>(res: Response): Promise<T> {
  const data = await readJsonBody<unknown>(res);
  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status}).`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export async function apiFetch<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  return readApiJson<T>(res);
}

/**
 * Client-Side API Error.
 * Thrown when internal Next.js API or BFF route returns a non-2xx status code.
 */
export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function executeSilentRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const refreshRes = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { Accept: 'application/json' },
        });
        return refreshRes.ok;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export interface ApiFetchOptions extends RequestInit {
  _retry?: boolean;
}

const RESERVED_RECORDING_SEGMENTS = new Set([
  'presign',
  'upload',
  'import-url',
  'search',
  'ask',
  'claim',
  'shared',
]);

function resolveGuestOwnershipToken(endpoint: string): string | null {
  if (typeof window === 'undefined') return null;
  const match = endpoint.match(/\/api\/(?:recordings|documents)\/([a-zA-Z0-9_-]+)/);
  const recId = match?.[1];
  if (!recId || RESERVED_RECORDING_SEGMENTS.has(recId)) return null;

  try {
    const raw = localStorage.getItem('youten_guest_tokens');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const tokens = parsed?.state?.guestTokens || [];
    const item = tokens.find((t: { id: string }) => t.id === recId);
    return item?.ownership_token ?? null;
  } catch {
    return null;
  }
}

/**
 * Shared authenticated fetch wrapper for browser/client components.
 * Automatically injects guest ownership headers and performs transparent single-flight
 * silent token refresh on 401 responses, returning the raw Response (ideal for SSE streams & blobs).
 */
export async function fetchWithAuth(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<Response> {
  const { _retry, ...fetchOptions } = options;
  const headers: Record<string, string> = {
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (!headers.Accept && !headers.accept) {
    headers.Accept = 'application/json';
  }

  // Automatically attach guest ownership token if available in localStorage for this recording
  if (!headers['x-ownership-token']) {
    const ownershipToken = resolveGuestOwnershipToken(endpoint);
    if (ownershipToken) {
      headers['x-ownership-token'] = ownershipToken;
    }
  }

  if (fetchOptions.body && typeof fetchOptions.body === 'string' && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(endpoint, {
    ...fetchOptions,
    headers,
  });

  const isAuthBypassEndpoint =
    endpoint.startsWith('/api/auth/login') ||
    endpoint.startsWith('/api/auth/refresh') ||
    endpoint.startsWith('/api/auth/register') ||
    endpoint.startsWith('/api/auth/logout');

  if (response.status === 401 && !_retry && !isAuthBypassEndpoint) {
    const refreshed = await executeSilentRefresh();
    if (refreshed) {
      return fetchWithAuth(endpoint, {
        ...options,
        _retry: true,
      });
    }
  }

  return response;
}

/**
 * Standard typed client fetcher for browser/client components.
 * Automatically injects headers, parses JSON, handles transparent 401 silent refresh,
 * and transforms HTTP errors into typed ApiClientError.
 */
export async function apiFetch<T>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const response = await fetchWithAuth(endpoint, options);

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorCode = typeof data === 'object' && data?.code ? String(data.code) : `HTTP_${response.status}`;
    const errorMessage =
      typeof data === 'object' && (data?.error || data?.message)
        ? String(data.error || data.message)
        : response.statusText || 'Request failed';
    const details = typeof data === 'object' && 'details' in data ? data.details : undefined;

    throw new ApiClientError(response.status, errorCode, errorMessage, details);
  }

  return data as T;
}

/**
 * Convenience helper to fetch and unwrap standard ApiResponse<T>.data envelope.
 */
export async function apiFetchData<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await apiFetch<{ data: T }>(endpoint, options);
  return response.data;
}

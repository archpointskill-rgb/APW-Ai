let inMemoryToken: string | null = null;
let interceptorInstalled = false;
const unauthorizedListeners = new Set<() => void>();

const nativeFetch: typeof window.fetch | null =
  typeof window !== 'undefined' && typeof window.fetch === 'function'
    ? window.fetch.bind(window)
    : null;

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setAuthToken(token: string | null): void {
  inMemoryToken = token && token.trim() ? token.trim() : null;
}

export function subscribeUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function isSameOriginApiUrl(input: RequestInfo | URL): string | null {
  try {
    const raw =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    if (raw.startsWith('/api/')) return raw;
    if (typeof window !== 'undefined') {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/')) {
        return parsed.pathname + parsed.search;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const fetchImpl = nativeFetch || window.fetch.bind(window);
  const apiPath = isSameOriginApiUrl(input);
  if (!apiPath) {
    return fetchImpl(input, init);
  }

  const headers = new Headers(
    init?.headers || (input instanceof Request ? input.headers : undefined)
  );
  if (inMemoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetchImpl(input, { ...init, headers });

  const isPublicAuthCall =
    apiPath.startsWith('/api/auth/login') ||
    apiPath.startsWith('/api/auth/client-login') ||
    apiPath.startsWith('/api/auth/claim-super-admin') ||
    apiPath.startsWith('/api/auth/status');

  if (res.status === 401 && !isPublicAuthCall && inMemoryToken) {
    inMemoryToken = null;
    unauthorizedListeners.forEach((cb) => cb());
  }

  return res;
}

export function installAuthenticatedFetchInterceptor(): void {
  if (interceptorInstalled || typeof window === 'undefined' || !nativeFetch) return;
  interceptorInstalled = true;

  try {
    const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
    const protoDesc =
      typeof Window !== 'undefined' ? Object.getOwnPropertyDescriptor(Window.prototype, 'fetch') : undefined;
    const desc = ownDesc || protoDesc;

    if (!desc || desc.configurable || desc.writable) {
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        writable: true,
        enumerable: desc?.enumerable ?? true,
        value: (input: RequestInfo | URL, init?: RequestInit) => apiFetch(input, init),
      });
    }
  } catch {
    // Environment locks window.fetch (e.g. non-configurable getter); explicit apiFetch calls remain unaffected.
  }
}

export async function downloadAuthenticatedBlob(url: string, fallbackFilename: string): Promise<void> {
  const res = await apiFetch(url);
  if (!res.ok) {
    let msg = `Download failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { error?: string };
      if (errJson.error) msg = errJson.error;
    } catch {
      // ignore non-json
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objUrl), 15000);
}

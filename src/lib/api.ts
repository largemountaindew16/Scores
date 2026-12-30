export class ApiError extends Error {
  constructor(message: string, public offline = false) {
    super(message);
  }
}

export interface Fetched<T> {
  data: T;
  /** True when the service worker answered from its offline copy */
  fromCache: boolean;
}

export async function getJSON<T>(url: string, signal?: AbortSignal): Promise<Fetched<T>> {
  let res: Response;
  try {
    res = await fetch(url, { signal, headers: { accept: 'application/json' }, cache: 'no-store' });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new ApiError(navigator.onLine ? 'The Scores server isn’t responding.' : 'You’re offline.', !navigator.onLine);
  }
  const fromCache = res.headers.get('x-sw-cache') === '1';
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    /* handled below */
  }
  if (!res.ok || body === null) throw new ApiError(body?.error || `The server returned an error (${res.status}).`);
  return { data: body as T, fromCache };
}

/**
 * In-memory cache with request de-duplication and stale fallback.
 * Every client shares one upstream call per key per TTL window, so the number of
 * calls to ESPN does not grow with the number of people using the app.
 */
interface Entry<T> {
  value: T;
  fetchedAt: number;
  expires: number;
}

export interface Cached<T> {
  value: T;
  fetchedAt: number;
  stale: boolean;
}

const MAX_ENTRIES = 600;
const STALE_LIMIT_MS = 24 * 3600_000;
const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<Entry<unknown>>>();

export async function cached<T>(key: string, ttl: (v: T) => number, loader: () => Promise<T>): Promise<Cached<T>> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && now < hit.expires) return { value: hit.value, fetchedAt: hit.fetchedAt, stale: false };

  let p = inflight.get(key) as Promise<Entry<T>> | undefined;
  if (!p) {
    p = (async () => {
      const value = await loader();
      const entry: Entry<T> = { value, fetchedAt: Date.now(), expires: Date.now() + ttl(value) };
      store.delete(key);
      store.set(key, entry);
      if (store.size > MAX_ENTRIES) store.delete(store.keys().next().value as string);
      return entry;
    })();
    inflight.set(key, p as Promise<Entry<unknown>>);
    p.finally(() => inflight.delete(key)).catch(() => {});
  }

  try {
    const e = await p;
    return { value: e.value, fetchedAt: e.fetchedAt, stale: false };
  } catch (err) {
    if (hit && now - hit.fetchedAt < STALE_LIMIT_MS) return { value: hit.value, fetchedAt: hit.fetchedAt, stale: true };
    throw err;
  }
}

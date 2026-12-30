import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getJSON } from './api';

interface Entry {
  data: unknown;
  at: number;
  fromCache: boolean;
}

/** Shared in-memory copy so switching dates or tabs back is instant. */
const memory = new Map<string, Entry>();
export const peek = <T,>(url: string) => memory.get(url)?.data as T | undefined;

export interface Poll<T> {
  data?: T;
  error?: ApiError;
  loading: boolean;
  refreshing: boolean;
  updatedAt?: number;
  fromCache: boolean;
  refresh: () => Promise<void>;
}

const RETRY_MS = 30_000;
const TIMEOUT_MS = 15_000;

/**
 * Fetches `url`, then re-fetches after `every(data)` ms (0 = don't poll).
 * Pauses while the app is in the background and catches up when it returns.
 */
export function usePoll<T>(url: string | null, every: (d: T | undefined) => number, active = true): Poll<T> {
  const snapshot = (u: string | null) => {
    const m = u ? memory.get(u) : undefined;
    return { data: m?.data as T | undefined, error: undefined as ApiError | undefined, loading: !m, refreshing: false, updatedAt: m?.at, fromCache: m?.fromCache ?? false };
  };
  const [state, setState] = useState(() => snapshot(url));
  const everyRef = useRef(every);
  everyRef.current = every;
  const timer = useRef<number | undefined>(undefined);
  const ctrl = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    if (!url) return;
    window.clearTimeout(timer.current);
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    const timeout = window.setTimeout(() => c.abort(), TIMEOUT_MS);
    setState((s) => ({ ...s, refreshing: true }));
    let next = 0;
    try {
      const r = await getJSON<T>(url, c.signal);
      memory.set(url, { data: r.data, at: Date.now(), fromCache: r.fromCache });
      if (ctrl.current !== c) return;
      setState({ data: r.data, error: undefined, loading: false, refreshing: false, updatedAt: Date.now(), fromCache: r.fromCache });
      next = everyRef.current(r.data);
    } catch (e) {
      if (ctrl.current !== c) return;
      const err = e instanceof ApiError ? e : new ApiError((e as Error)?.name === 'AbortError' ? 'The request took too long.' : 'Something went wrong.');
      setState((s) => ({ ...s, loading: false, refreshing: false, error: err }));
      next = RETRY_MS;
    } finally {
      window.clearTimeout(timeout);
    }
    if (next > 0 && document.visibilityState === 'visible') timer.current = window.setTimeout(load, next);
  }, [url]);

  /** Load now if the copy is older than its polling interval, otherwise wait out the remainder. */
  const resume = useCallback(() => {
    if (!url) return;
    window.clearTimeout(timer.current);
    const m = memory.get(url);
    if (!m) return void load();
    const interval = everyRef.current(m.data as T);
    const age = Date.now() - m.at;
    const limit = interval > 0 ? interval : 60_000;
    if (age >= limit) return void load();
    if (interval > 0) timer.current = window.setTimeout(load, limit - age);
  }, [url, load]);

  useEffect(() => {
    setState(snapshot(url));
    if (!url || !active) return;
    resume();
    const onVisible = () => (document.visibilityState === 'visible' ? resume() : window.clearTimeout(timer.current));
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', load);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', load);
      window.clearTimeout(timer.current);
      ctrl.current?.abort();
      ctrl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, active, resume, load]);

  return { ...state, refresh: load };
}

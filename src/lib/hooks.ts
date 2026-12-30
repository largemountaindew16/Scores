import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ukDate } from '../../shared/dates';
import { usePrefs } from './store';

const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const subscribeMq = (cb: () => void) => {
  mq?.addEventListener('change', cb);
  return () => mq?.removeEventListener('change', cb);
};

export function useResolvedTheme(): 'dark' | 'light' {
  const { theme } = usePrefs();
  const sysDark = useSyncExternalStore(subscribeMq, () => mq?.matches ?? true);
  return theme === 'system' ? (sysDark ? 'dark' : 'light') : theme;
}

/** Today's UK date; updates after midnight or when the app returns to the foreground. */
export function useToday() {
  const [today, setToday] = useState(ukDate);
  useEffect(() => {
    const f = () => setToday(ukDate());
    const id = window.setInterval(f, 60_000);
    document.addEventListener('visibilitychange', f);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', f);
    };
  }, []);
  return today;
}

/** Returns true briefly after `value` changes (not on first render). */
export function useChanged(value: unknown, ms = 1600) {
  const prev = useRef(value);
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (prev.current !== value && prev.current !== null && value !== null) {
      setChanged(true);
      const t = window.setTimeout(() => setChanged(false), ms);
      prev.current = value;
      return () => window.clearTimeout(t);
    }
    prev.current = value;
  }, [value, ms]);
  return changed;
}

export function useScrolled(threshold = 4) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > threshold);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, [threshold]);
  return scrolled;
}

/** Touch pull-to-refresh on the window scroller. */
export function usePullToRefresh(onRefresh: () => Promise<unknown>, enabled: boolean) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const cb = useRef(onRefresh);
  cb.current = onRefresh;
  useEffect(() => {
    if (!enabled) return;
    let startY: number | null = null;
    let dist = 0;
    const start = (e: TouchEvent) => {
      startY = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const move = (e: TouchEvent) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      dist = dy > 0 ? Math.min(100, dy * 0.42) : 0;
      setPull(dist);
    };
    const end = async () => {
      if (startY === null) return;
      startY = null;
      if (dist >= 60) {
        navigator.vibrate?.(8);
        setBusy(true);
        setPull(48);
        const min = new Promise((r) => setTimeout(r, 600));
        try {
          await Promise.all([cb.current(), min]);
        } finally {
          setBusy(false);
          setPull(0);
        }
      } else setPull(0);
      dist = 0;
    };
    window.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', end);
    return () => {
      window.removeEventListener('touchstart', start);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', end);
    };
  }, [enabled]);
  return { pull, busy };
}

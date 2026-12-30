import { useSyncExternalStore } from 'react';
import type { CompetitionId, Sport } from '../../shared/competitions';
import type { CompetitionBlock } from '../../shared/types';

export type ThemePref = 'dark' | 'light' | 'system';

export interface FavTeam {
  key: string;
  sport: Sport;
  id: string;
  name: string;
  logo?: string;
  logoDark?: string;
  abbr: string;
  color?: string;
}

export interface Prefs {
  theme: ThemePref;
  favourites: FavTeam[];
  collapsed: string[];
  comp: 'all' | CompetitionId;
  standingsComp: CompetitionId;
  favComp: CompetitionId;
}

const KEY = 'scores.prefs.v1';
const DEFAULTS: Prefs = { theme: 'dark', favourites: [], collapsed: [], comp: 'all', standingsComp: 'epl', favComp: 'epl' };

function createStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next: T) {
      state = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

function load(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}

const prefs = createStore<Prefs>(load());

export const usePrefs = () => useSyncExternalStore(prefs.subscribe, prefs.get);
export const getPrefs = prefs.get;

export function setPrefs(patch: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) {
  const cur = prefs.get();
  const next = { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: keep in memory */
  }
  prefs.set(next);
}

export const favKey = (sport: Sport, id: string) => `${sport}:${id}`;

export function toggleFavourite(t: FavTeam) {
  setPrefs((p) => ({
    favourites: p.favourites.some((f) => f.key === t.key) ? p.favourites.filter((f) => f.key !== t.key) : [...p.favourites, t],
  }));
  navigator.vibrate?.(8);
}

/** Last known availability of each competition's data, for the Settings screen. */
export type Health = Partial<Record<CompetitionId, { ok: boolean; stale: boolean; at: number | null; error?: string }>>;
const health = createStore<{ blocks: Health; source?: 'espn' | 'fixtures' }>({ blocks: {} });
export const useHealth = () => useSyncExternalStore(health.subscribe, health.get);
export function reportHealth(blocks: CompetitionBlock[], source: 'espn' | 'fixtures') {
  const next: Health = {};
  for (const b of blocks) next[b.id] = { ok: b.ok, stale: b.stale, at: b.fetchedAt, error: b.error };
  health.set({ blocks: next, source });
}

/** Android install prompt, captured early in main.tsx. */
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
const install = createStore<InstallEvent | null>(null);
export const useInstallPrompt = () => useSyncExternalStore(install.subscribe, install.get);
export const setInstallPrompt = (e: Event | null) => install.set(e as InstallEvent | null);

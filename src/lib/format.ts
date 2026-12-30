import { UK_TZ } from '../../shared/dates';
import type { Match, MatchStatus } from '../../shared/types';

const time = new Intl.DateTimeFormat('en-GB', { timeZone: UK_TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const dayLong = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
const dayShort = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
const dateTime = new Intl.DateTimeFormat('en-GB', { timeZone: UK_TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

const calendar = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
};

export const kickoff = (iso: string) => time.format(new Date(iso));
export const clockTime = (ms: number) => time.format(new Date(ms));
/** "Wednesday 30 December" */
export const longDay = (iso: string) => dayLong.format(calendar(iso)).replace(',', '');
/** "Sat 3 Jan" */
export const shortDay = (iso: string) => dayShort.format(calendar(iso)).replace(',', '');
/** "Sat 3 Jan, 15:00" */
export const matchWhen = (iso: string) => dateTime.format(new Date(iso)).replace(/,(?=[^,]*$)/, ',');

export const isLive = (m: Match) => m.status.kind === 'live' || m.status.kind === 'halftime';

/** Full-sentence status for the match screen. */
export function statusText(st: MatchStatus, sport: Match['sport']): string {
  switch (st.kind) {
    case 'live':
      return [st.label, st.sublabel].filter(Boolean).join(' ');
    case 'halftime':
      return sport === 'soccer' ? 'Half time' : 'Halftime';
    case 'final':
      if (sport === 'soccer') return st.label === 'AET' ? 'After extra time' : st.label === 'Pens' ? 'After penalties' : 'Full time';
      return st.sublabel ? `Final (${st.sublabel})` : 'Final';
    default:
      return st.label;
  }
}

/** "Bukayo Saka" -> "Saka", "Virgil van Dijk" -> "van Dijk", "Rodri" -> "Rodri" */
export function surname(full: string): string {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? parts.slice(1).join(' ') : full;
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

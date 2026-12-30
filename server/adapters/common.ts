import type { CompetitionDef, Sport } from '../../shared/competitions';
import type { Leader, Match, MatchStatus, Side, SideKey, StatRow, StatTable, Team } from '../../shared/types';

export const str = (v: unknown): string => (v === undefined || v === null ? '' : String(v));
const isDarkLogo = (l: any) => Array.isArray(l?.rel) && l.rel.includes('dark');

export function normTeam(t: any, record?: string): Team {
  const logos: any[] = Array.isArray(t?.logos) ? t.logos : [];
  const name: string = t?.displayName || t?.name || t?.shortDisplayName || 'TBC';
  return {
    id: str(t?.id),
    name,
    short: t?.shortDisplayName || name,
    abbr: t?.abbreviation || name.slice(0, 3).toUpperCase(),
    logo: t?.logo || logos.find((l) => !isDarkLogo(l))?.href || logos[0]?.href || undefined,
    logoDark: logos.find(isDarkLogo)?.href || undefined,
    color: /^[0-9a-f]{6}$/i.test(str(t?.color)) ? `#${t.color}` : undefined,
    record: record || undefined,
  };
}

/** 90'+3' -> 90+3'  ·  67' -> 67' */
export function footballClock(raw: unknown): string {
  const s = str(raw).replace(/\s/g, '');
  const m = /^(\d+)'?(?:\+(\d+)'?)?$/.exec(s);
  if (!m) return s;
  return `${m[1]}${m[2] ? `+${m[2]}` : ''}'`;
}

export function periodLabel(p: number | undefined): string {
  if (!p) return '';
  if (p <= 4) return `Q${p}`;
  return p === 5 ? 'OT' : `${p - 4}OT`;
}

export function normStatus(st: any, sport: Sport): MatchStatus {
  const t = st?.type ?? {};
  const name = str(t.name).toUpperCase();
  const state = str(t.state);
  const short = str(t.shortDetail);
  const period = Number(st?.period) || undefined;
  const clock = str(st?.displayClock) || undefined;
  const base = { period, clock };

  if (name.includes('POSTPONED')) return { ...base, kind: 'postponed', label: 'Postponed' };
  if (name.includes('CANCEL')) return { ...base, kind: 'cancelled', label: 'Cancelled' };
  if (name.includes('ABANDON')) return { ...base, kind: 'cancelled', label: 'Abandoned' };
  if (name.includes('SUSPEND')) return { ...base, kind: 'delayed', label: 'Suspended' };
  if (name.includes('DELAY')) return { ...base, kind: 'delayed', label: 'Delayed' };
  if (name.includes('HALFTIME')) return { ...base, kind: 'halftime', label: sport === 'soccer' ? 'HT' : 'Half' };

  if (state === 'in') {
    if (sport === 'soccer') {
      if (name.includes('SHOOTOUT')) return { ...base, kind: 'live', label: 'Pens' };
      const c = footballClock(clock ?? short);
      return { ...base, kind: 'live', label: c || 'Live' };
    }
    if (name.includes('END_PERIOD') || name.includes('END_OF_PERIOD')) return { ...base, kind: 'live', label: `End ${periodLabel(period)}` };
    return { ...base, kind: 'live', label: periodLabel(period) || 'Live', sublabel: clock && clock !== '0.0' ? clock : undefined };
  }

  if (state === 'post') {
    if (sport === 'soccer') {
      const label = name.includes('PEN') ? 'Pens' : name.includes('AET') ? 'AET' : 'FT';
      return { ...base, kind: 'final', label };
    }
    const ot = /\/(\d?OT)/i.exec(short)?.[1];
    return { ...base, kind: 'final', label: 'Final', sublabel: ot };
  }

  return { ...base, kind: 'scheduled', label: '' };
}

export function eventToMatch(ev: any, comp: CompetitionDef): Match | null {
  const c = ev?.competitions?.[0];
  if (!c) return null;
  const list: any[] = Array.isArray(c.competitors) ? c.competitors : [];
  const h = list.find((x) => x.homeAway === 'home') ?? list[0];
  const a = list.find((x) => x.homeAway === 'away') ?? list[1];
  if (!h || !a) return null;

  const st = ev.status ?? c.status;
  const status = normStatus(st, comp.sport);
  const state = str(st?.type?.state);
  const started = state === 'in' || state === 'post';
  const sit = c.situation;

  const side = (x: any): Side => {
    const recs = x.records ?? x.record;
    const rec = Array.isArray(recs) ? recs.find((r: any) => r.type === 'total' || r.name === 'overall') ?? recs[0] : undefined;
    const raw = x.score !== null && typeof x.score === 'object' ? x.score.displayValue ?? x.score.value : x.score;
    return {
      team: normTeam(x.team, rec?.summary ?? rec?.displayValue),
      score: started && raw !== undefined && raw !== null && raw !== '' ? str(raw) : null,
      winner: x.winner === true,
      shootout: x.shootoutScore !== undefined && x.shootoutScore !== null ? str(x.shootoutScore) : undefined,
      linescores: Array.isArray(x.linescores) && x.linescores.length ? x.linescores.map((l: any) => str(l.displayValue ?? l.value)) : undefined,
      possession: status.kind === 'live' && !!sit?.possession && str(sit.possession) === str(x.team?.id ?? x.id),
    };
  };

  return {
    id: str(ev.id),
    comp: comp.id,
    sport: comp.sport,
    start: ev.date ?? c.date ?? c.startDate,
    timeTbd: c.timeValid === false || ev.timeValid === false,
    status,
    home: side(h),
    away: side(a),
    venue: c.venue?.fullName || undefined,
    note: c.notes?.[0]?.headline || (c.series?.type === 'playoff' ? c.series?.summary : undefined) || undefined,
    situation: status.kind === 'live' ? sit?.downDistanceText || sit?.shortDownDistanceText || undefined : undefined,
  };
}

/** Builds the Match from a /summary response header. */
export function summaryMatch(j: any, comp: CompetitionDef): Match | null {
  const hc = j?.header?.competitions?.[0];
  if (!hc) return null;
  const m = eventToMatch({ id: j.header.id ?? hc.id, date: hc.date, status: hc.status, competitions: [hc] }, comp);
  if (m) m.venue = j.gameInfo?.venue?.fullName || m.venue;
  return m;
}

export type SideOf = (teamId: unknown) => SideKey | undefined;
export const sideResolver = (m: Match): SideOf => (id) => {
  const s = str(id);
  if (!s) return undefined;
  return s === m.home.team.id ? 'home' : s === m.away.team.id ? 'away' : undefined;
};

export function num(v: string): number | null {
  const m = /-?\d+(\.\d+)?/.exec(v.replace(/,/g, ''));
  return m ? Number(m[0]) : null;
}

export interface StatDef {
  name: string;
  label: string;
  pct?: boolean;
}

/** Side-by-side team statistics. Only rows the provider supplied for both teams are returned. */
export function teamStatRows(teams: any[] | undefined, sideOf: SideOf, defs?: StatDef[]): StatRow[] {
  const by: Record<SideKey, Map<string, any>> = { home: new Map(), away: new Map() };
  const order: string[] = [];
  for (const t of teams ?? []) {
    const s: SideKey | undefined = t?.homeAway === 'home' || t?.homeAway === 'away' ? t.homeAway : sideOf(t?.team?.id);
    if (!s) continue;
    for (const st of t.statistics ?? []) {
      if (!st?.name) continue;
      by[s].set(st.name, st);
      if (!order.includes(st.name)) order.push(st.name);
    }
  }
  const rows: StatRow[] = [];
  for (const key of defs ? defs.map((d) => d.name) : order) {
    const h = by.home.get(key);
    const a = by.away.get(key);
    if (!h || !a) continue;
    const def = defs?.find((d) => d.name === key);
    const fmt = (st: any) => {
      let d = str(st.displayValue ?? st.value).trim();
      if (def?.pct) {
        const n = num(d);
        if (n !== null) d = `${Math.round(n <= 1 && !d.includes('%') ? n * 100 : n)}%`;
      }
      return d;
    };
    const home = fmt(h);
    const away = fmt(a);
    if (!home && !away) continue;
    const numeric = (v: string) => /^-?\d+(\.\d+)?%?$/.test(v);
    const both = numeric(home) && numeric(away);
    rows.push({
      key,
      label: def?.label ?? h.displayName ?? h.label ?? h.abbreviation ?? key,
      home,
      away,
      homeValue: both ? num(home) : null,
      awayValue: both ? num(away) : null,
    });
  }
  return rows;
}

/** Player box-score tables, per side. */
export function boxTables(
  players: any[] | undefined,
  sideOf: SideOf,
  opts: { only?: string[]; titles?: Record<string, string>; priority?: string[] } = {},
): Record<SideKey, StatTable[]> {
  const out: Record<SideKey, StatTable[]> = { home: [], away: [] };
  for (const tp of players ?? []) {
    const s = sideOf(tp?.team?.id);
    if (!s) continue;
    const cats: any[] = tp.statistics ?? [];
    const ordered = opts.only ? opts.only.map((n) => cats.find((c) => c?.name === n)).filter(Boolean) : cats;
    for (const cat of ordered) {
      const labels: string[] = (cat.labels ?? cat.names ?? []).map(str);
      if (!labels.length) continue;
      const pri = opts.priority ?? [];
      const idx = [
        ...pri.map((p) => labels.indexOf(p)).filter((i) => i >= 0),
        ...labels.map((_, i) => i).filter((i) => !pri.includes(labels[i])),
      ];
      const reorder = (vals: any[]) => idx.map((i) => str(vals?.[i]));
      const rows = (cat.athletes ?? [])
        .map((a: any) => ({
          name: str(a?.athlete?.shortName || a?.athlete?.displayName),
          sub: a?.athlete?.position?.abbreviation || undefined,
          values: a?.didNotPlay ? [] : reorder(a?.stats ?? []),
          starter: a?.starter === true,
          dnp: a?.didNotPlay ? str(a.reason) || 'Did not play' : undefined,
        }))
        .filter((r: any) => r.name && (r.dnp || r.values.some((v: string) => v !== '')));
      if (!rows.length) continue;
      const totals = Array.isArray(cat.totals) && cat.totals.length === labels.length ? reorder(cat.totals) : undefined;
      out[s].push({ title: opts.titles?.[cat.name] ?? 'Players', labels: reorder(labels), rows, totals });
    }
  }
  return out;
}

export function leaders(list: any[] | undefined, sideOf: SideOf, cats?: string[]): Leader[] {
  const out: Leader[] = [];
  for (const tl of list ?? []) {
    const s = sideOf(tl?.team?.id);
    if (!s) continue;
    const groups: any[] = tl.leaders ?? [];
    const ordered = cats ? cats.map((n) => groups.find((g) => g?.name === n)).filter(Boolean) : groups.slice(0, 3);
    for (const cat of ordered) {
      const l = cat.leaders?.[0];
      if (!l?.athlete) continue;
      out.push({
        side: s,
        category: str(cat.displayName || cat.name),
        name: str(l.athlete.shortName || l.athlete.displayName),
        value: str(l.displayValue || l.mainStat?.value),
      });
    }
  }
  return out;
}

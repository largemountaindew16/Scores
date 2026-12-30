import { COMPETITIONS, COMP_BY_ID, type CompetitionDef, type CompetitionId } from '../shared/competitions';
import { addDays, ukDate } from '../shared/dates';
import type { CompetitionBlock, Match, MatchDetail, ScoresResponse, StandingsResponse, TeamsResponse } from '../shared/types';
import { basketballDetail } from './adapters/basketball';
import { eventToMatch, normTeam } from './adapters/common';
import { footballDetail } from './adapters/football';
import { nflDetail } from './adapters/nfl';
import { normStandings } from './adapters/standings';
import { cached } from './cache';
import { SITE, STANDINGS, UpstreamError, espnGet, source } from './espn';

const MIN = 60_000;
const espnDate = (iso: string) => iso.replace(/-/g, '');
const errorText = (e: unknown) => (e instanceof UpstreamError ? e.message : 'Unexpected error while reading data');

/** Shorter cache when something is live or about to start; long cache for finished days. */
function scoreboardTtl(j: any): number {
  const evs: any[] = j?.events ?? [];
  const now = Date.now();
  const state = (e: any) => e?.status?.type?.state ?? e?.competitions?.[0]?.status?.type?.state;
  if (evs.some((e) => state(e) === 'in')) return 15_000;
  if (evs.some((e) => state(e) === 'pre' && Math.abs(Date.parse(e.date) - now) < 45 * MIN)) return 30_000;
  if (evs.length && evs.every((e) => state(e) === 'post' && now - Date.parse(e.date) > 6 * 60 * MIN)) return 3 * 60 * MIN;
  return 5 * MIN;
}

async function competitionDay(comp: CompetitionDef, date: string): Promise<CompetitionBlock> {
  // ESPN's "dates" are US-based, so a UK day spans two ESPN days. Fetch both, keep UK-date matches.
  const days = [espnDate(addDays(date, -1)), espnDate(date)];
  const results = await Promise.allSettled(
    days.map((d) =>
      cached(`sb:${comp.id}:${d}`, scoreboardTtl, () => espnGet(`${SITE}/${comp.path}/scoreboard?dates=${d}&limit=300`)),
    ),
  );
  const ok = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  if (!ok.length) {
    const err = results.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    return { id: comp.id, ok: false, error: errorText(err?.reason), stale: false, fetchedAt: null, matches: [] };
  }

  const seen = new Set<string>();
  const matches: Match[] = [];
  let logo: string | undefined;
  let logoDark: string | undefined;
  for (const r of ok) {
    const league = r.value?.leagues?.[0];
    const logos: any[] = league?.logos ?? [];
    logo ??= logos.find((l) => !l?.rel?.includes('dark'))?.href;
    logoDark ??= logos.find((l) => l?.rel?.includes('dark'))?.href;
    for (const ev of r.value?.events ?? []) {
      const m = eventToMatch(ev, comp);
      if (!m || !m.start || seen.has(m.id) || ukDate(m.start) !== date) continue;
      seen.add(m.id);
      matches.push(m);
    }
  }
  matches.sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.home.team.name.localeCompare(b.home.team.name));
  return {
    id: comp.id,
    ok: true,
    stale: ok.length < results.length || ok.some((r) => r.stale),
    fetchedAt: Math.min(...ok.map((r) => r.fetchedAt)),
    logo,
    logoDark,
    matches,
  };
}

export async function getScores(date: string): Promise<ScoresResponse> {
  const blocks = await Promise.all(COMPETITIONS.map((c) => competitionDay(c, date)));
  return { date, generatedAt: Date.now(), source, blocks };
}

export async function getMatch(compId: CompetitionId, id: string): Promise<MatchDetail> {
  const comp = COMP_BY_ID[compId];
  const ttl = (j: any) => {
    const state = j?.header?.competitions?.[0]?.status?.type?.state;
    return state === 'in' ? 15_000 : state === 'pre' ? 2 * MIN : 30 * MIN;
  };
  const r = await cached(`sum:${comp.id}:${id}`, ttl, () => espnGet(`${SITE}/${comp.path}/summary?event=${id}`));
  const d = comp.sport === 'soccer' ? footballDetail(r.value, comp) : comp.sport === 'nba' ? basketballDetail(r.value, comp) : nflDetail(r.value, comp);
  if (!d) throw new UpstreamError('ESPN has no details for this match', 404);
  return { ...d, fetchedAt: r.fetchedAt, stale: r.stale } as MatchDetail;
}

export async function getStandings(compId: CompetitionId): Promise<StandingsResponse> {
  const comp = COMP_BY_ID[compId];
  const base = `${STANDINGS}/${comp.path}/standings`;
  const load = async () => {
    // For the NFL, level=3 asks for division-level groups; fall back to the default grouping.
    if (comp.sport === 'nfl') {
      try {
        const j = await espnGet(`${base}?level=3`);
        if (normStandings(j, comp).length) return j;
      } catch {
        /* fall through */
      }
    }
    return espnGet(base);
  };
  const r = await cached(`st:${comp.id}`, () => 10 * MIN, load);
  const groups = normStandings(r.value, comp);
  if (!groups.length) throw new UpstreamError('ESPN has no table for this competition yet', 404);
  return { comp: comp.id, groups, fetchedAt: r.fetchedAt, stale: r.stale };
}

export async function getTeams(compId: CompetitionId): Promise<TeamsResponse> {
  const comp = COMP_BY_ID[compId];
  const r = await cached(`teams:${comp.id}`, () => 24 * 60 * MIN, () => espnGet(`${SITE}/${comp.path}/teams`));
  const list: any[] = r.value?.sports?.[0]?.leagues?.[0]?.teams ?? [];
  const teams = list.map((x) => normTeam(x.team ?? x)).filter((t) => t.id).sort((a, b) => a.name.localeCompare(b.name));
  if (!teams.length) throw new UpstreamError('ESPN returned no teams', 404);
  return { comp: comp.id, teams };
}

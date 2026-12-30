import type { CompetitionDef } from '../../shared/competitions';
import type { NflDetail, ScoringPlay } from '../../shared/types';
import { boxTables, leaders, sideResolver, str, summaryMatch, teamStatRows } from './common';

export function nflDetail(j: any, comp: CompetitionDef): Omit<NflDetail, 'fetchedAt' | 'stale'> | null {
  const match = summaryMatch(j, comp);
  if (!match) return null;
  const sideOf = sideResolver(match);
  const scoringPlays: ScoringPlay[] = (j.scoringPlays ?? []).map((p: any) => ({
    period: Number(p?.period?.number) || 0,
    clock: str(p?.clock?.displayValue),
    side: sideOf(p?.team?.id),
    type: str(p?.type?.abbreviation || p?.type?.text),
    text: str(p?.text),
    homeScore: str(p?.homeScore),
    awayScore: str(p?.awayScore),
  }));
  return {
    sport: 'nfl',
    match,
    leaders: leaders(j.leaders, sideOf, ['passingYards', 'rushingYards', 'receivingYards']),
    scoringPlays,
    teamStats: teamStatRows(j.boxscore?.teams, sideOf),
    players: boxTables(j.boxscore?.players, sideOf, {
      only: ['passing', 'rushing', 'receiving'],
      titles: { passing: 'Passing', rushing: 'Rushing', receiving: 'Receiving' },
    }),
  };
}

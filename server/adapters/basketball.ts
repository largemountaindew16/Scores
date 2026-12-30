import type { CompetitionDef } from '../../shared/competitions';
import type { BasketballDetail } from '../../shared/types';
import { boxTables, leaders, sideResolver, summaryMatch, teamStatRows } from './common';

const PRIORITY = ['MIN', 'PTS', 'REB', 'AST', 'FG', '3PT', 'FT', 'STL', 'BLK', 'TO', 'PF', '+/-', 'OREB', 'DREB'];

export function basketballDetail(j: any, comp: CompetitionDef): Omit<BasketballDetail, 'fetchedAt' | 'stale'> | null {
  const match = summaryMatch(j, comp);
  if (!match) return null;
  const sideOf = sideResolver(match);
  return {
    sport: 'nba',
    match,
    leaders: leaders(j.leaders, sideOf, ['points', 'rebounds', 'assists']),
    teamStats: teamStatRows(j.boxscore?.teams, sideOf),
    players: boxTables(j.boxscore?.players, sideOf, { priority: PRIORITY }),
  };
}

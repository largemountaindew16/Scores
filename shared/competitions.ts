export type Sport = 'soccer' | 'nba' | 'nfl';
export type CompetitionId = 'epl' | 'facup' | 'eflcup' | 'ucl' | 'nba' | 'nfl';

export interface CompetitionDef {
  id: CompetitionId;
  name: string;
  sport: Sport;
  /** ESPN path segment, e.g. soccer/eng.1 */
  path: string;
  /** Whether a league table exists for this competition */
  hasTable: boolean;
  /** Used only for the fallback mark if the official logo fails to load */
  accent: string;
}

/** Order matches the competition selector in the brief. */
export const COMPETITIONS: CompetitionDef[] = [
  { id: 'epl', name: 'Premier League', sport: 'soccer', path: 'soccer/eng.1', hasTable: true, accent: '#3D195B' },
  { id: 'facup', name: 'FA Cup', sport: 'soccer', path: 'soccer/eng.fa', hasTable: false, accent: '#B5121B' },
  { id: 'eflcup', name: 'Carabao Cup', sport: 'soccer', path: 'soccer/eng.league_cup', hasTable: false, accent: '#00843D' },
  { id: 'ucl', name: 'Champions League', sport: 'soccer', path: 'soccer/uefa.champions', hasTable: true, accent: '#0B1E5B' },
  { id: 'nba', name: 'NBA', sport: 'nba', path: 'basketball/nba', hasTable: true, accent: '#C9082A' },
  { id: 'nfl', name: 'NFL', sport: 'nfl', path: 'football/nfl', hasTable: true, accent: '#013369' },
];

export const COMP_BY_ID = Object.fromEntries(COMPETITIONS.map((c) => [c.id, c])) as Record<CompetitionId, CompetitionDef>;
export const COMP_IDS = COMPETITIONS.map((c) => c.id);
export const isCompetitionId = (v: string): v is CompetitionId => Object.prototype.hasOwnProperty.call(COMP_BY_ID, v);

/** Competitions whose teams can be followed (brief: Premier League clubs, NBA teams, NFL teams). */
export const FAVOURITE_SOURCES: { comp: CompetitionId; label: string }[] = [
  { comp: 'epl', label: 'Premier League' },
  { comp: 'nba', label: 'NBA' },
  { comp: 'nfl', label: 'NFL' },
];

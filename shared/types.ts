import type { CompetitionId, Sport } from './competitions';

export type StatusKind = 'scheduled' | 'live' | 'halftime' | 'final' | 'postponed' | 'cancelled' | 'delayed';
export type SideKey = 'home' | 'away';

export interface Team {
  id: string;
  name: string;
  short: string;
  abbr: string;
  logo?: string;
  logoDark?: string;
  color?: string;
  record?: string;
}

export interface Side {
  team: Team;
  /** null until the game has started */
  score: string | null;
  winner: boolean;
  shootout?: string;
  linescores?: string[];
  possession?: boolean;
}

export interface MatchStatus {
  kind: StatusKind;
  /** Short label for lists: 67', HT, FT, Q3, Final */
  label: string;
  /** Secondary line, e.g. the game clock or OT */
  sublabel?: string;
  period?: number;
  clock?: string;
}

export interface Match {
  id: string;
  comp: CompetitionId;
  sport: Sport;
  start: string;
  timeTbd: boolean;
  status: MatchStatus;
  home: Side;
  away: Side;
  venue?: string;
  note?: string;
  situation?: string;
}

export interface CompetitionBlock {
  id: CompetitionId;
  ok: boolean;
  error?: string;
  /** True when some or all of this block is served from an older cache copy */
  stale: boolean;
  fetchedAt: number | null;
  logo?: string;
  logoDark?: string;
  matches: Match[];
}

export interface ScoresResponse {
  date: string;
  generatedAt: number;
  source: 'espn' | 'fixtures';
  blocks: CompetitionBlock[];
}

export interface StatRow {
  key: string;
  label: string;
  home: string;
  away: string;
  homeValue: number | null;
  awayValue: number | null;
}

export type FootballEventKind = 'goal' | 'penalty' | 'owngoal' | 'penmiss' | 'yellow' | 'red' | 'sub' | 'marker';

export interface FootballEvent {
  minute: string;
  kind: FootballEventKind;
  side?: SideKey;
  player?: string;
  secondary?: string;
}

export interface LineupPlayer {
  name: string;
  number?: string;
  position?: string;
  subbedIn?: boolean;
  subbedOut?: boolean;
}

export interface Lineup {
  side: SideKey;
  formation?: string;
  starters: LineupPlayer[];
  subs: LineupPlayer[];
}

export interface Leader {
  side: SideKey;
  category: string;
  name: string;
  value: string;
}

export interface StatTableRow {
  name: string;
  sub?: string;
  values: string[];
  starter?: boolean;
  dnp?: string;
}

export interface StatTable {
  title: string;
  labels: string[];
  rows: StatTableRow[];
  totals?: string[];
}

export interface ScoringPlay {
  period: number;
  clock: string;
  side?: SideKey;
  type: string;
  text: string;
  homeScore: string;
  awayScore: string;
}

interface DetailBase {
  match: Match;
  fetchedAt: number;
  stale: boolean;
}

export interface FootballDetail extends DetailBase {
  sport: 'soccer';
  events: FootballEvent[];
  stats: StatRow[];
  lineups: Lineup[];
  hasTable: boolean;
}

export interface BasketballDetail extends DetailBase {
  sport: 'nba';
  leaders: Leader[];
  teamStats: StatRow[];
  players: Record<SideKey, StatTable[]>;
}

export interface NflDetail extends DetailBase {
  sport: 'nfl';
  leaders: Leader[];
  scoringPlays: ScoringPlay[];
  teamStats: StatRow[];
  players: Record<SideKey, StatTable[]>;
}

export type MatchDetail = FootballDetail | BasketballDetail | NflDetail;

export interface StandingRow {
  rank: number;
  team: Team;
  stats: Record<string, string>;
  zone?: { color: string; label: string };
}

export interface StandingGroup {
  name: string;
  rows: StandingRow[];
}

export interface StandingsResponse {
  comp: CompetitionId;
  groups: StandingGroup[];
  fetchedAt: number;
  stale: boolean;
}

export interface TeamsResponse {
  comp: CompetitionId;
  teams: Team[];
}

export interface HealthResponse {
  ok: boolean;
  source: 'espn' | 'fixtures';
  time: number;
}

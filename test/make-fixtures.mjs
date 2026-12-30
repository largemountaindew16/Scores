// TEST ONLY. Writes ESPN-shaped JSON into test/fixtures so the UI can be exercised offline.
// The server only reads these when ESPN_FIXTURES_DIR is set, and the app then shows a "Test data" badge.
import { mkdir, rm, writeFile } from 'node:fs/promises';

const DIR = 'test/fixtures';
const SITE = 'https://site.api.espn.com/apis/site/v2/sports';
const V2 = 'https://site.api.espn.com/apis/v2/sports';
const name = (url) => url.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]+/g, '_') + '.json';
const put = (url, body) => writeFile(`${DIR}/${name(url)}`, JSON.stringify(body));

const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
const today = new Date();
const D = (offsetDays, hh, mm = 0) => {
  const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offsetDays, hh, mm));
  return d.toISOString().replace(':00.000Z', 'Z');
};

const EPL = [
  [359, 'Arsenal', 'Arsenal', 'ARS', 'DB0007'], [364, 'Liverpool', 'Liverpool', 'LIV', 'C8102E'], [382, 'Manchester City', 'Man City', 'MNC', '6CABDD'],
  [337, 'Brentford', 'Brentford', 'BRE', 'D20000'], [363, 'Chelsea', 'Chelsea', 'CHE', '034694'], [368, 'Everton', 'Everton', 'EVE', '003399'],
  [361, 'Newcastle United', 'Newcastle', 'NEW', '241F20'], [362, 'Aston Villa', 'Aston Villa', 'AVL', '670E36'], [393, 'Nottingham Forest', 'Nottm Forest', 'NFO', 'DD0000'],
  [380, 'Wolverhampton Wanderers', 'Wolves', 'WOL', 'FDB913'], [367, 'Tottenham Hotspur', 'Tottenham', 'TOT', '132257'], [360, 'Manchester United', 'Man United', 'MAN', 'DA291C'],
  [331, 'Brighton & Hove Albion', 'Brighton', 'BHA', '0057B8'], [349, 'AFC Bournemouth', 'Bournemouth', 'BOU', 'DA291C'], [370, 'Fulham', 'Fulham', 'FUL', '000000'],
  [384, 'Crystal Palace', 'Crystal Palace', 'CRY', '1B458F'], [371, 'West Ham United', 'West Ham', 'WHU', '7A263A'], [357, 'Leeds United', 'Leeds', 'LEE', '1D428A'],
  [379, 'Burnley', 'Burnley', 'BUR', '6C1D45'], [366, 'Sunderland', 'Sunderland', 'SUN', 'EB172B'],
].map(([id, displayName, shortDisplayName, abbreviation, color]) => ({ id: String(id), displayName, shortDisplayName, abbreviation, color, logo: `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png` }));
const T = Object.fromEntries(EPL.map((t) => [t.abbreviation, t]));

const NBA = [
  ['BOS', 'Boston Celtics', 'Celtics', 2, 'E', '007A33'], ['NY', 'New York Knicks', 'Knicks', 18, 'E', '1D428A'], ['MIA', 'Miami Heat', 'Heat', 14, 'E', '98002E'],
  ['IND', 'Indiana Pacers', 'Pacers', 11, 'E', '002D62'], ['CLE', 'Cleveland Cavaliers', 'Cavaliers', 5, 'E', '860038'], ['MIL', 'Milwaukee Bucks', 'Bucks', 15, 'E', '00471B'],
  ['ORL', 'Orlando Magic', 'Magic', 19, 'E', '0077C0'], ['PHI', 'Philadelphia 76ers', '76ers', 20, 'E', '006BB6'], ['ATL', 'Atlanta Hawks', 'Hawks', 1, 'E', 'E03A3E'],
  ['DET', 'Detroit Pistons', 'Pistons', 8, 'E', 'C8102E'], ['CHI', 'Chicago Bulls', 'Bulls', 4, 'E', 'CE1141'], ['TOR', 'Toronto Raptors', 'Raptors', 28, 'E', 'CE1141'],
  ['BKN', 'Brooklyn Nets', 'Nets', 17, 'E', '000000'], ['CHA', 'Charlotte Hornets', 'Hornets', 30, 'E', '1D1160'], ['WSH', 'Washington Wizards', 'Wizards', 27, 'E', '002B5C'],
  ['OKC', 'Oklahoma City Thunder', 'Thunder', 25, 'W', '007AC1'], ['DEN', 'Denver Nuggets', 'Nuggets', 7, 'W', '0E2240'], ['LAL', 'Los Angeles Lakers', 'Lakers', 13, 'W', '552583'],
  ['GS', 'Golden State Warriors', 'Warriors', 9, 'W', '1D428A'], ['HOU', 'Houston Rockets', 'Rockets', 10, 'W', 'CE1141'], ['MIN', 'Minnesota Timberwolves', 'Timberwolves', 16, 'W', '0C2340'],
  ['SA', 'San Antonio Spurs', 'Spurs', 24, 'W', 'C4CED4'], ['DAL', 'Dallas Mavericks', 'Mavericks', 6, 'W', '0053BC'], ['MEM', 'Memphis Grizzlies', 'Grizzlies', 29, 'W', '5D76A9'],
  ['LAC', 'LA Clippers', 'Clippers', 12, 'W', 'C8102E'], ['PHX', 'Phoenix Suns', 'Suns', 21, 'W', '1D1160'], ['SAC', 'Sacramento Kings', 'Kings', 23, 'W', '5A2D81'],
  ['POR', 'Portland Trail Blazers', 'Trail Blazers', 22, 'W', 'E03A3E'], ['NO', 'New Orleans Pelicans', 'Pelicans', 3, 'W', '0C2340'], ['UTAH', 'Utah Jazz', 'Jazz', 26, 'W', '002B5C'],
].map(([abbreviation, displayName, shortDisplayName, id, conf, color]) => ({ id: String(id), displayName, shortDisplayName, abbreviation, color, conf, logo: `https://a.espncdn.com/i/teamlogos/nba/500/${abbreviation.toLowerCase()}.png` }));
const N = Object.fromEntries(NBA.map((t) => [t.abbreviation, t]));

const NFL_DIVS = {
  'AFC East': ['BUF Buffalo Bills|Bills|2', 'MIA Miami Dolphins|Dolphins|15', 'NE New England Patriots|Patriots|17', 'NYJ New York Jets|Jets|20'],
  'AFC North': ['BAL Baltimore Ravens|Ravens|33', 'PIT Pittsburgh Steelers|Steelers|23', 'CIN Cincinnati Bengals|Bengals|4', 'CLE Cleveland Browns|Browns|5'],
  'AFC South': ['HOU Houston Texans|Texans|34', 'IND Indianapolis Colts|Colts|11', 'JAX Jacksonville Jaguars|Jaguars|30', 'TEN Tennessee Titans|Titans|10'],
  'AFC West': ['KC Kansas City Chiefs|Chiefs|12', 'LAC Los Angeles Chargers|Chargers|24', 'DEN Denver Broncos|Broncos|7', 'LV Las Vegas Raiders|Raiders|13'],
  'NFC East': ['PHI Philadelphia Eagles|Eagles|21', 'WSH Washington Commanders|Commanders|28', 'DAL Dallas Cowboys|Cowboys|6', 'NYG New York Giants|Giants|19'],
  'NFC North': ['DET Detroit Lions|Lions|8', 'GB Green Bay Packers|Packers|9', 'MIN Minnesota Vikings|Vikings|16', 'CHI Chicago Bears|Bears|3'],
  'NFC South': ['TB Tampa Bay Buccaneers|Buccaneers|27', 'ATL Atlanta Falcons|Falcons|1', 'NO New Orleans Saints|Saints|18', 'CAR Carolina Panthers|Panthers|29'],
  'NFC West': ['LAR Los Angeles Rams|Rams|14', 'SEA Seattle Seahawks|Seahawks|26', 'SF San Francisco 49ers|49ers|25', 'ARI Arizona Cardinals|Cardinals|22'],
};
const NFL = [];
for (const [div, list] of Object.entries(NFL_DIVS)) for (const s of list) {
  const [head, shortDisplayName, id] = s.split('|');
  const [abbreviation, ...rest] = head.split(' ');
  NFL.push({ id, displayName: rest.join(' '), shortDisplayName, abbreviation, div, logo: `https://a.espncdn.com/i/teamlogos/nfl/500/${abbreviation.toLowerCase()}.png` });
}
const F = Object.fromEntries(NFL.map((t) => [t.abbreviation, t]));

const status = (state, name, extra = {}) => ({ type: { state, name, completed: state === 'post', shortDetail: extra.short ?? '' }, displayClock: extra.clock ?? '0:00', period: extra.period ?? 0 });
const comp = (home, away, o = {}) => ({
  date: o.date,
  timeValid: o.timeValid ?? true,
  venue: o.venue ? { fullName: o.venue } : undefined,
  notes: o.note ? [{ headline: o.note }] : [],
  situation: o.situation,
  competitors: [
    { homeAway: 'home', team: home, score: o.hs ?? '0', winner: o.hw ?? false, linescores: o.hls?.map((v) => ({ value: v, displayValue: String(v) })), records: o.hr ? [{ type: 'total', summary: o.hr }] : undefined },
    { homeAway: 'away', team: away, score: o.as ?? '0', winner: o.aw ?? false, linescores: o.als?.map((v) => ({ value: v, displayValue: String(v) })), records: o.ar ? [{ type: 'total', summary: o.ar }] : undefined },
  ],
});
const event = (id, date, st, home, away, o = {}) => ({ id: String(id), date, status: st, competitions: [comp(home, away, { ...o, date })] });
const board = (leagueId, events, leagueLogo) => ({ leagues: [{ id: leagueId, logos: leagueLogo ? [{ href: leagueLogo, rel: ['full', 'default'] }, { href: leagueLogo.replace('/500/', '/500-dark/'), rel: ['full', 'dark'] }] : [] }], events });

await rm(DIR, { recursive: true, force: true });
await mkdir(DIR, { recursive: true });

const days = [-1, 0, 1].map((o) => ymd(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + o))));
const sb = (path, d) => `${SITE}/${path}/scoreboard?dates=${d}&limit=300`;

// ── Premier League ──
const eplLogo = 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png';
const eplToday = [
  event(740001, D(0, 18, 30), status('in', 'STATUS_SECOND_HALF', { clock: "90'+3'", period: 2 }), T.ARS, T.LIV, { hs: '2', as: '1', venue: 'Emirates Stadium' }),
  event(740002, D(0, 19, 30), status('in', 'STATUS_HALFTIME', { clock: "45'", period: 1 }), T.MNC, T.BRE, { hs: '0', as: '0', venue: 'Etihad Stadium' }),
  event(740003, D(0, 15, 0), status('post', 'STATUS_FULL_TIME', { short: 'FT' }), T.CHE, T.EVE, { hs: '3', as: '1', hw: true, venue: 'Stamford Bridge' }),
  event(740004, D(0, 20, 45), status('pre', 'STATUS_SCHEDULED'), T.NEW, T.AVL, { venue: "St James' Park" }),
  event(740005, D(0, 17, 30), status('pre', 'STATUS_POSTPONED'), T.NFO, T.WOL, { venue: 'City Ground' }),
];
const eplYesterday = [
  event(739990, D(-1, 20, 0), status('post', 'STATUS_FULL_TIME'), T.TOT, T.MAN, { hs: '2', as: '2' }),
  event(739991, D(-1, 19, 30), status('post', 'STATUS_FULL_TIME'), T.BHA, T.BOU, { hs: '0', as: '1', aw: true }),
];
const eplTomorrow = [
  event(740010, D(1, 12, 30), status('pre', 'STATUS_SCHEDULED'), T.FUL, T.CRY),
  event(740011, D(1, 15, 0), status('pre', 'STATUS_SCHEDULED'), T.WHU, T.LEE),
  event(740012, D(1, 17, 30), status('pre', 'STATUS_SCHEDULED'), T.BUR, T.SUN),
];
await put(sb('soccer/eng.1', days[0]), board('700', eplYesterday, eplLogo));
await put(sb('soccer/eng.1', days[1]), board('700', eplToday, eplLogo));
await put(sb('soccer/eng.1', days[2]), board('700', eplTomorrow, eplLogo));

// ── FA Cup / Champions League: quiet days ──
for (const d of days) {
  await put(sb('soccer/eng.fa', d), board('40', [], 'https://a.espncdn.com/i/leaguelogos/soccer/500/40.png'));
  await put(sb('soccer/uefa.champions', d), board('775', [], 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png'));
}
// Carabao Cup: yesterday & today OK, tomorrow deliberately missing to test the per-competition error state.
await put(sb('soccer/eng.league_cup', days[0]), board('41', [], null));
await put(sb('soccer/eng.league_cup', days[1]), board('41', [], null));

// ── NBA ──
const nbaLogo = 'https://a.espncdn.com/i/teamlogos/leagues/500/nba.png';
const nbaYesterdayET = [
  event(401810001, D(0, 0, 30), status('post', 'STATUS_FINAL', { short: 'Final', period: 4 }), N.BOS, N.LAL, { hs: '112', as: '108', hw: true, hls: [28, 30, 25, 29], als: [31, 22, 27, 28], hr: '24-9', ar: '20-13', venue: 'TD Garden' }),
  event(401810002, D(0, 1, 0), status('post', 'STATUS_FINAL', { short: 'Final/OT', period: 5 }), N.MIA, N.NY, { hs: '119', as: '121', aw: true, hls: [27, 26, 30, 25, 11], als: [25, 29, 28, 26, 13], hr: '17-15', ar: '22-11' }),
];
const nbaTodayET = [
  event(401810003, D(0, 19, 0), status('in', 'STATUS_IN_PROGRESS', { clock: '4:21', period: 3 }), N.SA, N.IND, { hs: '78', as: '74', hls: [29, 26, 23], als: [24, 28, 22], hr: '19-13', ar: '18-14', venue: 'The O2, London' }),
  event(401810004, D(1, 0, 0), status('pre', 'STATUS_SCHEDULED'), N.GS, N.DEN, { hr: '18-15', ar: '23-10' }),
];
await put(sb('basketball/nba', days[0]), board('46', nbaYesterdayET, nbaLogo));
await put(sb('basketball/nba', days[1]), board('46', nbaTodayET, nbaLogo));
await put(sb('basketball/nba', days[2]), board('46', [], nbaLogo));

// ── NFL ──
const nflLogo = 'https://a.espncdn.com/i/teamlogos/leagues/500/nfl.png';
await put(sb('football/nfl', days[0]), board('28', [
  event(401772001, D(0, 1, 15), status('post', 'STATUS_FINAL', { short: 'Final' }), F.KC, F.BUF, { hs: '27', as: '24', hw: true, hls: [7, 10, 0, 10], als: [3, 7, 7, 7], hr: '12-4', ar: '11-5', venue: 'GEHA Field at Arrowhead Stadium' }),
], nflLogo));
await put(sb('football/nfl', days[1]), board('28', [
  event(401772002, D(0, 19, 30), status('in', 'STATUS_IN_PROGRESS', { clock: '8:42', period: 2 }), F.DET, F.GB, {
    hs: '14', as: '10', hls: [7, 7], als: [3, 7], hr: '13-3', ar: '10-6', venue: 'Ford Field',
    situation: { downDistanceText: '2nd & 7 at GB 35', possession: F.DET.id },
  }),
], nflLogo));
await put(sb('football/nfl', days[2]), board('28', [], nflLogo));

// ── Summaries ──
const header = (e) => ({ id: e.id, competitions: [{ ...e.competitions[0], status: e.status }] });
const ath = (n, j, pos) => ({ athlete: { displayName: n, shortName: n.replace(/^(\S)\S*\s/, '$1. '), position: { abbreviation: pos } }, jersey: String(j) });

await put(`${SITE}/soccer/eng.1/summary?event=740001`, {
  header: header(eplToday[0]),
  gameInfo: { venue: { fullName: 'Emirates Stadium' } },
  keyEvents: [
    { type: { type: 'goal', text: 'Goal' }, clock: { displayValue: "23'" }, team: { id: '359' }, participants: [{ athlete: { displayName: 'Bukayo Saka' } }], text: 'Goal! Arsenal 1, Liverpool 0. Bukayo Saka (Arsenal) left footed shot from the centre of the box. Assisted by Martin Ødegaard.' },
    { type: { type: 'yellow-card', text: 'Yellow Card' }, clock: { displayValue: "31'" }, team: { id: '364' }, participants: [{ athlete: { displayName: 'Alexis Mac Allister' } }] },
    { type: { type: 'halftime', text: 'Halftime' }, clock: { displayValue: "45'" } },
    { type: { type: 'goal---header', text: 'Goal - Header' }, clock: { displayValue: "58'" }, team: { id: '364' }, participants: [{ athlete: { displayName: 'Virgil van Dijk' } }], text: 'Goal! Arsenal 1, Liverpool 1. Virgil van Dijk (Liverpool) header from the centre of the box. Assisted by Mohamed Salah with a cross following a corner.' },
    { type: { type: 'substitution', text: 'Substitution' }, clock: { displayValue: "66'" }, team: { id: '359' }, participants: [{ athlete: { displayName: 'Gabriel Jesus' } }, { athlete: { displayName: 'Kai Havertz' } }], text: 'Substitution, Arsenal. Gabriel Jesus replaces Kai Havertz.' },
    { type: { type: 'penalty---scored', text: 'Penalty - Scored' }, clock: { displayValue: "84'" }, team: { id: '359' }, participants: [{ athlete: { displayName: 'Martin Ødegaard' } }], text: 'Goal! Arsenal 2, Liverpool 1. Martin Ødegaard (Arsenal) converts the penalty with a right footed shot.' },
    { type: { type: 'red-card', text: 'Red Card' }, clock: { displayValue: "90'+1'" }, team: { id: '364' }, participants: [{ athlete: { displayName: 'Ibrahima Konaté' } }] },
  ],
  boxscore: {
    teams: [
      { team: { id: '359' }, statistics: [{ name: 'possessionPct', displayValue: '46.8' }, { name: 'totalShots', displayValue: '14' }, { name: 'shotsOnTarget', displayValue: '6' }, { name: 'wonCorners', displayValue: '7' }, { name: 'foulsCommitted', displayValue: '11' }, { name: 'offsides', displayValue: '2' }, { name: 'passPct', displayValue: '0.84' }, { name: 'yellowCards', displayValue: '1' }, { name: 'redCards', displayValue: '0' }, { name: 'saves', displayValue: '3' }] },
      { team: { id: '364' }, statistics: [{ name: 'possessionPct', displayValue: '53.2' }, { name: 'totalShots', displayValue: '11' }, { name: 'shotsOnTarget', displayValue: '4' }, { name: 'wonCorners', displayValue: '5' }, { name: 'foulsCommitted', displayValue: '14' }, { name: 'offsides', displayValue: '1' }, { name: 'passPct', displayValue: '0.87' }, { name: 'yellowCards', displayValue: '2' }, { name: 'redCards', displayValue: '1' }, { name: 'saves', displayValue: '4' }] },
    ],
  },
  rosters: [
    { homeAway: 'home', team: { id: '359' }, formation: '4-3-3', roster: [
      ['David Raya', 22, 'G'], ['Ben White', 4, 'RB'], ['William Saliba', 2, 'CB'], ['Gabriel Magalhães', 6, 'CB'], ['Riccardo Calafiori', 33, 'LB'], ['Martin Ødegaard', 8, 'CM'], ['Declan Rice', 41, 'CM'], ['Mikel Merino', 23, 'CM'], ['Bukayo Saka', 7, 'RW'], ['Kai Havertz', 29, 'CF', false, true], ['Gabriel Martinelli', 11, 'LW'],
    ].map(([n, j, p, sIn, sOut], i) => ({ starter: true, formationPlace: String(i + 1), jersey: String(j), athlete: { displayName: n }, position: { abbreviation: p }, subbedIn: !!sIn, subbedOut: !!sOut }))
      .concat([['Gabriel Jesus', 9, 'F', true], ['Jorginho', 20, 'M'], ['Kieran Tierney', 3, 'D'], ['Neto', 32, 'G']].map(([n, j, p, sIn]) => ({ starter: false, jersey: String(j), athlete: { displayName: n }, position: { abbreviation: p }, subbedIn: !!sIn }))) },
    { homeAway: 'away', team: { id: '364' }, formation: '4-2-3-1', roster: [
      ['Alisson Becker', 1, 'G'], ['Trent Alexander-Arnold', 66, 'RB'], ['Ibrahima Konaté', 5, 'CB'], ['Virgil van Dijk', 4, 'CB'], ['Andrew Robertson', 26, 'LB'], ['Ryan Gravenberch', 38, 'DM'], ['Alexis Mac Allister', 10, 'DM'], ['Mohamed Salah', 11, 'RW'], ['Dominik Szoboszlai', 8, 'AM'], ['Cody Gakpo', 18, 'LW'], ['Darwin Núñez', 9, 'CF'],
    ].map(([n, j, p], i) => ({ starter: true, formationPlace: String(i + 1), jersey: String(j), athlete: { displayName: n }, position: { abbreviation: p } })) },
  ],
});

const box = (team, labels, players, totals) => ({ team: { id: team.id }, statistics: [{ labels, athletes: players.map(([n, pos, starter, stats, dnp]) => ({ ...ath(n, 0, pos), starter, didNotPlay: !!dnp, reason: dnp || undefined, stats: stats ?? [] })), totals }] });
const NBA_L = ['MIN', 'FG', '3PT', 'FT', 'OREB', 'DREB', 'REB', 'AST', 'STL', 'BLK', 'TO', 'PF', '+/-', 'PTS'];
await put(`${SITE}/basketball/nba/summary?event=401810001`, {
  header: header(nbaYesterdayET[0]),
  gameInfo: { venue: { fullName: 'TD Garden' } },
  leaders: [
    { team: { id: N.BOS.id }, leaders: [{ name: 'points', displayName: 'Points', leaders: [{ displayValue: '34', athlete: { displayName: 'Jayson Tatum', shortName: 'J. Tatum' } }] }, { name: 'rebounds', displayName: 'Rebounds', leaders: [{ displayValue: '11', athlete: { displayName: 'Al Horford', shortName: 'A. Horford' } }] }, { name: 'assists', displayName: 'Assists', leaders: [{ displayValue: '8', athlete: { displayName: 'Jrue Holiday', shortName: 'J. Holiday' } }] }] },
    { team: { id: N.LAL.id }, leaders: [{ name: 'points', displayName: 'Points', leaders: [{ displayValue: '31', athlete: { displayName: 'Luka Dončić', shortName: 'L. Dončić' } }] }, { name: 'rebounds', displayName: 'Rebounds', leaders: [{ displayValue: '13', athlete: { displayName: 'Deandre Ayton', shortName: 'D. Ayton' } }] }, { name: 'assists', displayName: 'Assists', leaders: [{ displayValue: '10', athlete: { displayName: 'LeBron James', shortName: 'L. James' } }] }] },
  ],
  boxscore: {
    teams: [
      { team: { id: N.BOS.id }, statistics: [{ name: 'fieldGoalsMade-fieldGoalsAttempted', label: 'FG', displayValue: '41-88' }, { name: 'fieldGoalPct', label: 'Field Goal %', displayValue: '46.6' }, { name: 'threePointFieldGoalsMade-threePointFieldGoalsAttempted', label: '3PT', displayValue: '16-42' }, { name: 'totalRebounds', label: 'Rebounds', displayValue: '47' }, { name: 'assists', label: 'Assists', displayValue: '26' }, { name: 'turnovers', label: 'Turnovers', displayValue: '11' }] },
      { team: { id: N.LAL.id }, statistics: [{ name: 'fieldGoalsMade-fieldGoalsAttempted', label: 'FG', displayValue: '40-85' }, { name: 'fieldGoalPct', label: 'Field Goal %', displayValue: '47.1' }, { name: 'threePointFieldGoalsMade-threePointFieldGoalsAttempted', label: '3PT', displayValue: '12-35' }, { name: 'totalRebounds', label: 'Rebounds', displayValue: '42' }, { name: 'assists', label: 'Assists', displayValue: '24' }, { name: 'turnovers', label: 'Turnovers', displayValue: '14' }] },
    ],
    players: [
      box(N.BOS, NBA_L, [
        ['Jayson Tatum', 'SF', true, ['38', '12-24', '5-11', '5-6', '1', '7', '8', '5', '1', '0', '3', '2', '+9', '34']],
        ['Jaylen Brown', 'SG', true, ['36', '9-19', '2-7', '4-4', '1', '4', '5', '3', '2', '1', '2', '3', '+4', '24']],
        ['Jrue Holiday', 'PG', true, ['34', '5-11', '3-6', '0-0', '0', '4', '4', '8', '1', '0', '1', '2', '+6', '13']],
        ['Al Horford', 'C', true, ['30', '4-9', '3-7', '0-0', '2', '9', '11', '2', '0', '2', '1', '1', '+2', '11']],
        ['Derrick White', 'G', true, ['33', '5-12', '3-8', '2-2', '0', '3', '3', '4', '2', '1', '1', '2', '+5', '15']],
        ['Payton Pritchard', 'G', false, ['22', '4-9', '0-3', '0-0', '0', '2', '2', '3', '0', '0', '2', '1', '-3', '8']],
        ['Neemias Queta', 'C', false, ['14', '2-4', '0-0', '3-4', '3', '3', '6', '1', '0', '1', '1', '3', '-1', '7']],
        ['Xavier Tillman', 'F', false, null, 'Coach’s decision'],
      ], ['240', '41-88', '16-42', '14-16', '7', '40', '47', '26', '6', '5', '11', '14', '', '112']),
      box(N.LAL, NBA_L, [
        ['Luka Dončić', 'PG', true, ['37', '11-23', '4-10', '5-6', '1', '6', '7', '7', '1', '0', '4', '2', '-5', '31']],
        ['LeBron James', 'SF', true, ['35', '9-18', '2-6', '4-5', '1', '6', '7', '10', '1', '1', '3', '1', '-2', '24']],
        ['Austin Reaves', 'SG', true, ['34', '6-14', '3-8', '4-4', '0', '3', '3', '4', '1', '0', '2', '2', '-6', '19']],
        ['Deandre Ayton', 'C', true, ['30', '6-10', '0-0', '0-2', '5', '8', '13', '1', '0', '2', '2', '4', '-3', '12']],
        ['Rui Hachimura', 'F', true, ['28', '4-10', '2-5', '2-2', '0', '4', '4', '1', '0', '0', '1', '2', '-4', '12']],
        ['Marcus Smart', 'G', false, ['20', '2-6', '1-4', '1-2', '0', '2', '2', '1', '2', '0', '2', '3', '+2', '6']],
      ], ['240', '40-85', '12-35', '16-21', '7', '35', '42', '24', '5', '3', '14', '17', '', '108']),
    ],
  },
});

const NFL_PASS = ['C/ATT', 'YDS', 'AVG', 'TD', 'INT', 'SACKS', 'QBR', 'RTG'];
const NFL_RUSH = ['CAR', 'YDS', 'AVG', 'TD', 'LONG'];
const NFL_REC = ['REC', 'YDS', 'AVG', 'TD', 'LONG', 'TGTS'];
const nflBox = (team, pass, rush, rec) => ({
  team: { id: team.id },
  statistics: [
    { name: 'passing', labels: NFL_PASS, athletes: pass.map(([n, s]) => ({ ...ath(n, 0, 'QB'), stats: s })) },
    { name: 'rushing', labels: NFL_RUSH, athletes: rush.map(([n, s]) => ({ ...ath(n, 0, 'RB'), stats: s })) },
    { name: 'receiving', labels: NFL_REC, athletes: rec.map(([n, s]) => ({ ...ath(n, 0, 'WR'), stats: s })) },
    { name: 'kicking', labels: ['FG', 'PCT'], athletes: [] },
  ],
});
await put(`${SITE}/football/nfl/summary?event=401772002`, {
  header: header({ ...event(401772002, D(0, 19, 30), status('in', 'STATUS_IN_PROGRESS', { clock: '8:42', period: 2 }), F.DET, F.GB, { hs: '14', as: '10', hls: [7, 7], als: [3, 7], hr: '13-3', ar: '10-6', situation: { downDistanceText: '2nd & 7 at GB 35', possession: F.DET.id } }) }),
  gameInfo: { venue: { fullName: 'Ford Field' } },
  scoringPlays: [
    { type: { abbreviation: 'TD' }, text: 'Jahmyr Gibbs 12 yd run (Jake Bates kick)', period: { number: 1 }, clock: { displayValue: '9:14' }, team: { id: F.DET.id }, homeScore: 7, awayScore: 0 },
    { type: { abbreviation: 'FG' }, text: 'Brandon McManus 41 yd field goal', period: { number: 1 }, clock: { displayValue: '2:03' }, team: { id: F.GB.id }, homeScore: 7, awayScore: 3 },
    { type: { abbreviation: 'TD' }, text: 'Jordan Love pass to Jayden Reed for 28 yds (Brandon McManus kick)', period: { number: 2 }, clock: { displayValue: '13:40' }, team: { id: F.GB.id }, homeScore: 7, awayScore: 10 },
    { type: { abbreviation: 'TD' }, text: 'Jared Goff pass to Amon-Ra St. Brown for 9 yds (Jake Bates kick)', period: { number: 2 }, clock: { displayValue: '10:55' }, team: { id: F.DET.id }, homeScore: 14, awayScore: 10 },
  ],
  leaders: [
    { team: { id: F.DET.id }, leaders: [{ name: 'passingYards', displayName: 'Passing yards', leaders: [{ displayValue: '14/19, 168 YDS, 1 TD', athlete: { displayName: 'Jared Goff', shortName: 'J. Goff' } }] }, { name: 'rushingYards', displayName: 'Rushing yards', leaders: [{ displayValue: '9 CAR, 61 YDS, 1 TD', athlete: { displayName: 'Jahmyr Gibbs', shortName: 'J. Gibbs' } }] }, { name: 'receivingYards', displayName: 'Receiving yards', leaders: [{ displayValue: '5 REC, 72 YDS, 1 TD', athlete: { displayName: 'Amon-Ra St. Brown', shortName: 'A. St. Brown' } }] }] },
    { team: { id: F.GB.id }, leaders: [{ name: 'passingYards', displayName: 'Passing yards', leaders: [{ displayValue: '11/17, 141 YDS, 1 TD', athlete: { displayName: 'Jordan Love', shortName: 'J. Love' } }] }, { name: 'rushingYards', displayName: 'Rushing yards', leaders: [{ displayValue: '8 CAR, 37 YDS', athlete: { displayName: 'Josh Jacobs', shortName: 'J. Jacobs' } }] }, { name: 'receivingYards', displayName: 'Receiving yards', leaders: [{ displayValue: '3 REC, 54 YDS, 1 TD', athlete: { displayName: 'Jayden Reed', shortName: 'J. Reed' } }] }] },
  ],
  boxscore: {
    teams: [
      { team: { id: F.DET.id }, statistics: [{ name: 'firstDowns', label: '1st Downs', displayValue: '11' }, { name: 'totalYards', label: 'Total Yards', displayValue: '232' }, { name: 'netPassingYards', label: 'Passing', displayValue: '161' }, { name: 'rushingYards', label: 'Rushing', displayValue: '71' }, { name: 'thirdDownEff', label: '3rd down efficiency', displayValue: '4-6' }, { name: 'turnovers', label: 'Turnovers', displayValue: '0' }, { name: 'possessionTime', label: 'Possession', displayValue: '13:02' }] },
      { team: { id: F.GB.id }, statistics: [{ name: 'firstDowns', label: '1st Downs', displayValue: '8' }, { name: 'totalYards', label: 'Total Yards', displayValue: '181' }, { name: 'netPassingYards', label: 'Passing', displayValue: '133' }, { name: 'rushingYards', label: 'Rushing', displayValue: '48' }, { name: 'thirdDownEff', label: '3rd down efficiency', displayValue: '2-5' }, { name: 'turnovers', label: 'Turnovers', displayValue: '1' }, { name: 'possessionTime', label: 'Possession', displayValue: '8:16' }] },
    ],
    players: [
      nflBox(F.DET, [['Jared Goff', ['14/19', '168', '8.8', '1', '0', '1-7', '78.4', '121.8']]], [['Jahmyr Gibbs', ['9', '61', '6.8', '1', '22']], ['David Montgomery', ['4', '10', '2.5', '0', '5']]], [['Amon-Ra St. Brown', ['5', '72', '14.4', '1', '31']], ['Sam LaPorta', ['4', '43', '10.8', '0', '18']], ['Jameson Williams', ['3', '38', '12.7', '0', '21']]]),
      nflBox(F.GB, [['Jordan Love', ['11/17', '141', '8.3', '1', '1', '2-8', '55.2', '88.1']]], [['Josh Jacobs', ['8', '37', '4.6', '0', '11']]], [['Jayden Reed', ['3', '54', '18.0', '1', '28']], ['Tucker Kraft', ['4', '41', '10.3', '0', '16']]]),
    ],
  },
});

// ── Standings ──
const stat = (name, value, displayValue = String(value)) => ({ name, value, displayValue });
const eplRows = [
  ['ARS', 18, 13, 3, 2, 39, 15], ['LIV', 18, 12, 4, 2, 37, 18], ['MNC', 18, 11, 4, 3, 36, 19], ['CHE', 18, 10, 5, 3, 33, 20], ['AVL', 18, 10, 3, 5, 28, 22],
  ['NEW', 18, 9, 5, 4, 30, 21], ['TOT', 18, 8, 5, 5, 32, 25], ['BHA', 18, 8, 5, 5, 28, 24], ['BOU', 18, 8, 4, 6, 26, 24], ['MAN', 18, 7, 6, 5, 25, 23],
  ['FUL', 18, 7, 5, 6, 24, 24], ['BRE', 18, 7, 3, 8, 29, 30], ['CRY', 18, 6, 6, 6, 21, 22], ['NFO', 18, 6, 5, 7, 20, 23], ['EVE', 18, 5, 6, 7, 18, 23],
  ['WHU', 18, 5, 4, 9, 22, 32], ['LEE', 18, 4, 5, 9, 19, 30], ['WOL', 18, 3, 5, 10, 18, 33], ['BUR', 18, 3, 4, 11, 15, 31], ['SUN', 18, 2, 5, 11, 14, 34],
];
await put(`${V2}/soccer/eng.1/standings`, {
  children: [{ name: 'English Premier League', standings: { entries: eplRows.map(([a, p, w, d, l, gf, ga], i) => ({
    team: { ...T[a], logos: [{ href: T[a].logo }] },
    note: i < 4 ? { color: '#81D6AC', description: 'Champions League' } : i === 4 ? { color: '#B2D7F5', description: 'Europa League' } : i >= 17 ? { color: '#FF7F84', description: 'Relegation' } : undefined,
    stats: [stat('rank', i + 1), stat('gamesPlayed', p), stat('wins', w), stat('ties', d), stat('losses', l), stat('pointDifferential', gf - ga, gf - ga > 0 ? `+${gf - ga}` : String(gf - ga)), stat('points', w * 3 + d)],
  })) } }],
});

const nbaEntries = (conf) => NBA.filter((t) => t.conf === conf).map((t, i) => {
  const w = 26 - i - (i % 3); const l = 33 - w;
  return { team: { ...t, logos: [{ href: t.logo }] }, stats: [stat('wins', w), stat('losses', l), stat('winPercent', w / (w + l), (w / (w + l)).toFixed(3).replace(/^0/, '')), stat('gamesBehind', i ? (i * 1.5).toFixed(1) : 0, i ? (i * 1.5).toFixed(1) : '-'), stat('playoffSeed', i + 1)] };
});
await put(`${V2}/basketball/nba/standings`, { children: [{ name: 'Eastern Conference', abbreviation: 'East', standings: { entries: nbaEntries('E') } }, { name: 'Western Conference', abbreviation: 'West', standings: { entries: nbaEntries('W') } }] });

const nflConf = (c) => ({
  name: c === 'AFC' ? 'American Football Conference' : 'National Football Conference', abbreviation: c,
  children: Object.keys(NFL_DIVS).filter((d) => d.startsWith(c)).map((div, di) => ({
    name: div,
    standings: { entries: NFL.filter((t) => t.div === div).map((t, i) => {
      const w = 13 - i * 3 + (di % 2); const l = 16 - w; const pct = w / 16;
      return { team: { ...t, logos: [{ href: t.logo }] }, stats: [stat('wins', w), stat('losses', l), stat('ties', 0), stat('winPercent', pct, pct.toFixed(3).replace(/^0/, '')), stat('playoffSeed', di + 1 + i * 4)] };
    }) },
  })),
});
await put(`${V2}/football/nfl/standings?level=3`, { children: [nflConf('AFC'), nflConf('NFC')] });

// ── Teams ──
await put(`${SITE}/soccer/eng.1/teams`, { sports: [{ leagues: [{ teams: EPL.map((t) => ({ team: { ...t, logos: [{ href: t.logo }] } })) }] }] });
await put(`${SITE}/basketball/nba/teams`, { sports: [{ leagues: [{ teams: NBA.map((t) => ({ team: { ...t, logos: [{ href: t.logo }] } })) }] }] });
await put(`${SITE}/football/nfl/teams`, { sports: [{ leagues: [{ teams: NFL.map((t) => ({ team: { ...t, logos: [{ href: t.logo }] } })) }] }] });

console.log('Fixtures written to', DIR);

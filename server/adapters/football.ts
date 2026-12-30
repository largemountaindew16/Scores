import type { CompetitionDef } from '../../shared/competitions';
import type { FootballDetail, FootballEvent, FootballEventKind, Lineup, LineupPlayer, SideKey } from '../../shared/types';
import { footballClock, sideResolver, str, summaryMatch, teamStatRows, type StatDef } from './common';

const STATS: StatDef[] = [
  { name: 'possessionPct', label: 'Possession', pct: true },
  { name: 'expectedGoals', label: 'Expected goals (xG)' },
  { name: 'totalShots', label: 'Shots' },
  { name: 'shotsOnTarget', label: 'Shots on target' },
  { name: 'wonCorners', label: 'Corners' },
  { name: 'foulsCommitted', label: 'Fouls' },
  { name: 'offsides', label: 'Offsides' },
  { name: 'passPct', label: 'Pass accuracy', pct: true },
  { name: 'totalPasses', label: 'Passes' },
  { name: 'saves', label: 'Saves' },
  { name: 'yellowCards', label: 'Yellow cards' },
  { name: 'redCards', label: 'Red cards' },
];

function classify(e: any): FootballEventKind | null {
  const t = `${str(e?.type?.type)} ${str(e?.type?.text)}`.toLowerCase();
  if (e?.shootout === true || t.includes('shootout')) return null;
  if (t.includes('own goal') || t.includes('own-goal')) return 'owngoal';
  if (t.includes('penalty') && (t.includes('miss') || t.includes('saved'))) return 'penmiss';
  if (t.includes('penalty') && (t.includes('scored') || t.includes('goal'))) return 'penalty';
  if (t.includes('goal') || e?.scoringPlay === true) return 'goal';
  if (t.includes('red') || t.includes('second yellow')) return 'red';
  if (t.includes('yellow')) return 'yellow';
  if (t.includes('substitution')) return 'sub';
  if (t.includes('halftime') || t.includes('half time') || t.includes('end regular') || t.includes('extra time')) return 'marker';
  return null;
}

const markerText = (e: any) => {
  const t = str(e?.type?.text).toLowerCase();
  if (t.includes('half')) return 'Half time';
  if (t.includes('extra')) return 'Extra time';
  return 'End of 90 minutes';
};

export function footballDetail(j: any, comp: CompetitionDef): Omit<FootballDetail, 'fetchedAt' | 'stale'> | null {
  const match = summaryMatch(j, comp);
  if (!match) return null;
  const sideOf = sideResolver(match);

  const events: FootballEvent[] = [];
  for (const e of j.keyEvents ?? []) {
    const kind = classify(e);
    if (!kind) continue;
    if (kind === 'marker') {
      events.push({ kind, minute: '', secondary: markerText(e) });
      continue;
    }
    const names: string[] = (e.participants ?? []).map((p: any) => str(p?.athlete?.displayName)).filter(Boolean);
    const text = str(e.text);
    let player: string | undefined = names[0];
    let secondary: string | undefined;
    if (kind === 'goal' || kind === 'penalty') {
      const assist = /assisted by ([^.]+?)(?:\s+(?:with|following|after)\b|\.|$)/i.exec(text)?.[1]?.trim();
      secondary = kind === 'penalty' ? 'Penalty' : assist ? `Assist: ${assist}` : undefined;
    } else if (kind === 'owngoal') secondary = 'Own goal';
    else if (kind === 'penmiss') secondary = 'Penalty missed';
    else if (kind === 'sub') {
      const m = /\.\s*([^.]+?) replaces ([^.]+?)\.?\s*$/i.exec(text);
      const on = m?.[1]?.trim() ?? names[0];
      const off = m?.[2]?.trim() ?? names[1];
      player = on;
      secondary = off ? `Off: ${off}` : undefined;
    }
    if (!player && kind !== 'sub') player = text.split('.')[0] || undefined;
    events.push({ kind, minute: footballClock(e.clock?.displayValue), side: sideOf(e.team?.id), player, secondary });
  }

  // ESPN's team on an own goal can mean either side. Choose the reading that matches the score.
  const goals = events.filter((e) => e.kind === 'goal' || e.kind === 'penalty' || e.kind === 'owngoal');
  if (goals.some((g) => g.kind === 'owngoal')) {
    const tally = (flip: boolean) => {
      let h = 0;
      let a = 0;
      for (const g of goals) {
        let s = g.side;
        if (g.kind === 'owngoal' && flip && s) s = s === 'home' ? 'away' : 'home';
        if (s === 'home') h++;
        else if (s === 'away') a++;
      }
      return `${h}-${a}`;
    };
    const actual = `${match.home.score}-${match.away.score}`;
    const flip = tally(false) === actual && tally(true) !== actual ? false : true;
    if (flip) for (const g of goals) if (g.kind === 'owngoal' && g.side) g.side = g.side === 'home' ? 'away' : 'home';
  }
  // Drop a leading marker or duplicate markers (feeds sometimes repeat them).
  const cleaned = events.filter((e, i) => e.kind !== 'marker' || (i > 0 && events[i - 1].kind !== 'marker'));

  const lineups: Lineup[] = [];
  for (const r of j.rosters ?? []) {
    const side: SideKey | undefined = r?.homeAway === 'home' || r?.homeAway === 'away' ? r.homeAway : sideOf(r?.team?.id);
    const roster: any[] = r?.roster ?? [];
    if (!side || !roster.length) continue;
    const toP = (p: any): LineupPlayer => ({
      name: str(p?.athlete?.displayName),
      number: p?.jersey ? str(p.jersey) : undefined,
      position: p?.position?.abbreviation || undefined,
      subbedIn: p?.subbedIn === true || p?.subbedIn?.didSub === true,
      subbedOut: p?.subbedOut === true || p?.subbedOut?.didSub === true,
    });
    lineups.push({
      side,
      formation: r.formation || undefined,
      starters: roster
        .filter((p) => p?.starter)
        .sort((a, b) => (Number(a.formationPlace) || 99) - (Number(b.formationPlace) || 99))
        .map(toP),
      subs: roster.filter((p) => !p?.starter).map(toP),
    });
  }
  lineups.sort((a) => (a.side === 'home' ? -1 : 1));

  return {
    sport: 'soccer',
    match,
    events: cleaned,
    stats: teamStatRows(j.boxscore?.teams, sideOf, STATS),
    lineups,
    hasTable: comp.hasTable,
  };
}

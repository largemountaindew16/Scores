import type { CompetitionDef } from '../../shared/competitions';
import type { StandingGroup, StandingRow } from '../../shared/types';
import { normTeam, str } from './common';

interface Leaf {
  name: string;
  abbreviation: string;
  entries: any[];
}

function walk(node: any, out: Leaf[]) {
  if (!node) return;
  if (Array.isArray(node.standings?.entries) && node.standings.entries.length) {
    out.push({ name: str(node.name), abbreviation: str(node.abbreviation), entries: node.standings.entries });
  }
  for (const c of node.children ?? []) walk(c, out);
}

const n = (v: string | undefined) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

export function normStandings(j: any, comp: CompetitionDef): StandingGroup[] {
  const leaves: Leaf[] = [];
  walk(j, leaves);
  return leaves.map((leaf) => {
    const rows: (StandingRow & { raw: Record<string, number | null> })[] = leaf.entries.map((e: any) => {
      const stats: Record<string, string> = {};
      const raw: Record<string, number | null> = {};
      for (const s of e.stats ?? []) {
        const key = str(s?.name);
        if (!key || key in stats) continue;
        stats[key] = str(s.displayValue ?? s.value);
        raw[key] = typeof s.value === 'number' ? s.value : n(str(s.value));
      }
      return {
        rank: 0,
        team: normTeam(e.team),
        stats,
        raw,
        zone: e.note?.color ? { color: str(e.note.color).startsWith('#') ? str(e.note.color) : `#${e.note.color}`, label: str(e.note.description) } : undefined,
      };
    });

    if (comp.sport === 'soccer') {
      const ranked = rows.every((r) => r.raw.rank != null);
      rows.sort((a, b) =>
        ranked ? a.raw.rank! - b.raw.rank! : (b.raw.points ?? 0) - (a.raw.points ?? 0) || (b.raw.pointDifferential ?? 0) - (a.raw.pointDifferential ?? 0),
      );
    } else {
      const seeded = rows.every((r) => r.raw.playoffSeed != null && r.raw.playoffSeed! > 0);
      rows.sort((a, b) =>
        seeded ? a.raw.playoffSeed! - b.raw.playoffSeed! : (b.raw.winPercent ?? 0) - (a.raw.winPercent ?? 0) || (b.raw.wins ?? 0) - (a.raw.wins ?? 0),
      );
    }

    const name = comp.sport === 'nfl' && leaf.abbreviation && leaf.name.length > 18 ? leaf.abbreviation : leaf.name;
    return {
      name,
      rows: rows.map(({ raw, ...r }, i) => ({ ...r, rank: comp.sport === 'soccer' && raw.rank != null ? raw.rank : i + 1 })),
    };
  });
}

import type { Sport } from '../../shared/competitions';
import type { Match, SideKey, StandingGroup, StatRow, StatTable } from '../../shared/types';
import { cx } from '../lib/format';
import { favKey, usePrefs } from '../lib/store';
import { StarIcon } from './Icons';
import { TeamLogo } from './Logos';

/** Side-by-side team statistic with a centre-out comparison bar. */
export function StatCompare({ rows, match }: { rows: StatRow[]; match: Match }) {
  return (
    <div className="card px-4 pt-3 pb-1">
      <div className="flex items-center justify-between pb-1">
        <TeamLogo team={match.home.team} sport={match.sport} size={22} />
        <TeamLogo team={match.away.team} sport={match.sport} size={22} />
      </div>
      {rows.map((r) => {
        const h = r.homeValue;
        const a = r.awayValue;
        const max = h !== null && a !== null ? Math.max(h, a) : 0;
        const lead: SideKey | null = h !== null && a !== null && h !== a ? (h > a ? 'home' : 'away') : null;
        return (
          <div key={r.key} className="py-3 border-t border-sep first-of-type:border-0">
            <div className="flex items-center justify-between gap-3">
              <span className={cx('w-16 tabular-nums text-[16px]', lead === 'home' ? 'font-semibold' : 'text-fg/80')}>{r.home}</span>
              <span className="text-[14px] text-muted text-center">{r.label}</span>
              <span className={cx('w-16 tabular-nums text-[16px] text-right', lead === 'away' ? 'font-semibold' : 'text-fg/80')}>{r.away}</span>
            </div>
            {max > 0 && (
              <div className="mt-2 flex gap-1.5 h-[5px]" aria-hidden>
                <div className="flex-1 flex justify-end rounded-full bg-raised overflow-hidden">
                  <div className={cx('h-full rounded-full transition-[width] duration-500', lead === 'away' ? 'bg-faint' : 'bg-fg')} style={{ width: `${(h! / max) * 100}%` }} />
                </div>
                <div className="flex-1 flex rounded-full bg-raised overflow-hidden">
                  <div className={cx('h-full rounded-full transition-[width] duration-500', lead === 'home' ? 'bg-faint' : 'bg-fg')} style={{ width: `${(a! / max) * 100}%` }} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Quarter-by-quarter scores. */
export function LineScore({ match }: { match: Match }) {
  const h = match.home.linescores ?? [];
  const a = match.away.linescores ?? [];
  const n = Math.max(h.length, a.length, 4);
  const head = Array.from({ length: n }, (_, i) => (i < 4 ? String(i + 1) : i === 4 ? 'OT' : `${i - 3}OT`));
  const current = match.status.kind === 'live' ? (match.status.period ?? 0) - 1 : -1;
  const row = (side: SideKey) => {
    const s = match[side];
    const ls = side === 'home' ? h : a;
    return (
      <tr className="border-t border-sep">
        <td className="py-2.5 pl-4">
          <span className="flex items-center gap-2.5">
            <TeamLogo team={s.team} sport={match.sport} size={22} />
            <span className="text-[15px] font-medium">{s.team.abbr}</span>
          </span>
        </td>
        {head.map((_, i) => (
          <td key={i} className={cx('text-center tabular-nums text-[15px]', i === current ? 'text-live font-semibold' : 'text-fg/80')}>
            {ls[i] ?? ''}
          </td>
        ))}
        <td className="pr-4 text-right tabular-nums text-[16px] font-semibold">{s.score ?? ''}</td>
      </tr>
    );
  };
  return (
    <div className="card overflow-x-auto no-scrollbar">
      <table className="w-full min-w-[300px]">
        <thead>
          <tr className="text-[12px] text-muted">
            <th className="py-2.5 pl-4 text-left font-medium">Team</th>
            {head.map((x) => (
              <th key={x} className="font-medium w-9">
                {x}
              </th>
            ))}
            <th className="pr-4 text-right font-medium w-10">T</th>
          </tr>
        </thead>
        <tbody>
          {row('home')}
          {row('away')}
        </tbody>
      </table>
    </div>
  );
}

/** Box score with a sticky player column. */
export function DataTable({ table, showTitle }: { table: StatTable; showTitle?: boolean }) {
  let benchShown = false;
  return (
    <div className="mt-4 first:mt-0">
      {showTitle && <h3 className="px-1 mb-2 text-[15px] font-semibold">{table.title}</h3>}
      <div className="card overflow-x-auto no-scrollbar">
        <table className="min-w-full text-[14px] tabular-nums">
          <thead>
            <tr className="text-[12px] text-muted">
              <th className="table-sticky text-left font-medium py-2.5 pl-4 pr-3 min-w-[132px]">{table.rows.some((r) => r.starter) ? 'Starters' : 'Player'}</th>
              {table.labels.map((l, i) => (
                <th key={i} className="font-medium px-2.5 text-right whitespace-nowrap last:pr-4">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => {
              const bench = !r.starter && table.rows.some((x) => x.starter) && !benchShown;
              if (bench) benchShown = true;
              return [
                bench && (
                  <tr key={`b${i}`} className="border-t border-sep text-[12px] text-muted">
                    <td className="table-sticky py-2.5 pl-4 font-medium">Bench</td>
                    <td colSpan={table.labels.length} />
                  </tr>
                ),
                <tr key={i} className="border-t border-sep">
                  <td className="table-sticky py-2.5 pl-4 pr-3 whitespace-nowrap">
                    <span className="font-medium">{r.name}</span>
                    {r.sub && <span className="ml-1.5 text-[12px] text-muted">{r.sub}</span>}
                  </td>
                  {r.dnp ? (
                    <td colSpan={table.labels.length} className="px-2.5 pr-4 text-left text-[13px] text-muted whitespace-nowrap">
                      {r.dnp}
                    </td>
                  ) : (
                    r.values.map((v, j) => (
                      <td key={j} className={cx('px-2.5 text-right whitespace-nowrap last:pr-4', j === 1 && table.labels[1] === 'PTS' ? 'font-semibold' : 'text-fg/85')}>
                        {v}
                      </td>
                    ))
                  )}
                </tr>,
              ];
            })}
            {table.totals && (
              <tr className="border-t border-sep font-semibold">
                <td className="table-sticky py-2.5 pl-4">Team</td>
                {table.totals.map((v, j) => (
                  <td key={j} className="px-2.5 text-right last:pr-4">
                    {v}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type Col = { key: string; label: string; w: string; strong?: boolean };
const COLS: Record<Sport, Col[]> = {
  soccer: [
    { key: 'gamesPlayed', label: 'P', w: 'w-7' },
    { key: 'wins', label: 'W', w: 'w-7' },
    { key: 'ties', label: 'D', w: 'w-7' },
    { key: 'losses', label: 'L', w: 'w-7' },
    { key: 'pointDifferential', label: 'GD', w: 'w-9' },
    { key: 'points', label: 'Pts', w: 'w-9', strong: true },
  ],
  nba: [
    { key: 'wins', label: 'W', w: 'w-8' },
    { key: 'losses', label: 'L', w: 'w-8' },
    { key: 'winPercent', label: 'PCT', w: 'w-12', strong: true },
    { key: 'gamesBehind', label: 'GB', w: 'w-10' },
  ],
  nfl: [
    { key: 'wins', label: 'W', w: 'w-8' },
    { key: 'losses', label: 'L', w: 'w-8' },
    { key: 'ties', label: 'T', w: 'w-7' },
    { key: 'winPercent', label: 'PCT', w: 'w-12', strong: true },
  ],
};

export function StandingsTable({ group, sport, highlight }: { group: StandingGroup; sport: Sport; highlight?: Set<string> }) {
  const { favourites } = usePrefs();
  const favs = new Set(favourites.map((f) => f.key));
  const cols = COLS[sport];
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center h-9 pl-4 pr-3 text-[12px] font-medium text-muted">
        <span className="w-6">#</span>
        <span className="flex-1 pl-8">Team</span>
        {cols.map((c) => (
          <span key={c.key} className={cx(c.w, 'text-right')}>
            {c.label}
          </span>
        ))}
      </div>
      {group.rows.map((r) => {
        const hl = highlight?.has(r.team.id);
        const fav = favs.has(favKey(sport, r.team.id));
        return (
          <div key={r.team.id} className={cx('relative flex items-center h-12 pl-4 pr-3 border-t border-sep', hl && 'bg-raised')}>
            {r.zone && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full" style={{ background: r.zone.color }} title={r.zone.label} />}
            <span className="w-6 text-[13px] text-muted tabular-nums">{r.rank}</span>
            <TeamLogo team={r.team} sport={sport} size={22} />
            <span className={cx('flex-1 min-w-0 truncate pl-2.5 text-[15px]', hl ? 'font-semibold' : 'font-medium')}>{r.team.short}</span>
            {fav && <StarIcon filled className="w-3.5 h-3.5 mr-1 text-star shrink-0" />}
            {cols.map((c) => (
              <span key={c.key} className={cx(c.w, 'text-right tabular-nums text-[14px]', c.strong ? 'font-semibold' : 'text-fg/75')}>
                {r.stats[c.key] ?? '–'}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function ZoneLegend({ groups }: { groups: StandingGroup[] }) {
  const zones = new Map<string, string>();
  for (const g of groups) for (const r of g.rows) if (r.zone?.label && !zones.has(r.zone.label)) zones.set(r.zone.label, r.zone.color);
  if (!zones.size) return null;
  return (
    <ul className="mt-4 px-1 flex flex-col gap-2">
      {[...zones].map(([label, color]) => (
        <li key={label} className="flex items-center gap-2.5 text-[13px] text-muted">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

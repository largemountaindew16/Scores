import { Fragment, useState } from 'react';
import type { FootballDetail, FootballEvent, Lineup, SideKey, StandingsResponse } from '../../../shared/types';
import { BallIcon, CardIcon, MissIcon, SubIcon } from '../../components/Icons';
import { BlockSkeleton } from '../../components/States';
import { StandingsTable, StatCompare, ZoneLegend } from '../../components/Tables';
import { cx, surname } from '../../lib/format';
import { usePoll } from '../../lib/poll';
import { Heading, TabEmpty, TeamToggle } from './shared';

function EventIcon({ kind }: { kind: FootballEvent['kind'] }) {
  const c = 'w-5 h-5 shrink-0';
  if (kind === 'goal' || kind === 'penalty' || kind === 'owngoal') return <BallIcon className={cx(c, kind === 'owngoal' ? 'text-danger' : 'text-fg')} />;
  if (kind === 'penmiss') return <MissIcon className={cx(c, 'text-muted')} />;
  if (kind === 'yellow') return <CardIcon className={c} colour="#F5C518" />;
  if (kind === 'red') return <CardIcon className={c} colour="#E5484D" />;
  return <SubIcon className={c} />;
}

/** Goalscorers under each team in the header: "Saka 23', 67'". */
export function Scorers({ events, side }: { events: FootballEvent[]; side: SideKey }) {
  const map = new Map<string, string[]>();
  for (const e of events) {
    if (e.side !== side || !e.player || !(e.kind === 'goal' || e.kind === 'penalty' || e.kind === 'owngoal')) continue;
    const key = surname(e.player);
    const tag = e.kind === 'penalty' ? ' (P)' : e.kind === 'owngoal' ? ' (OG)' : '';
    map.set(key, [...(map.get(key) ?? []), `${e.minute}${tag}`]);
  }
  if (!map.size) return null;
  return (
    <ul className={cx('flex flex-col gap-0.5 text-[12px] leading-4 text-muted', side === 'away' && 'items-end text-right')}>
      {[...map].map(([n, mins]) => (
        <li key={n}>
          {n} {mins.join(', ')}
        </li>
      ))}
    </ul>
  );
}

function Overview({ d }: { d: FootballDetail }) {
  const st = d.match.status.kind;
  if (!d.events.length) {
    return <TabEmpty>{st === 'scheduled' ? 'Goals, cards and substitutions will appear here once the match starts.' : 'ESPN hasn’t published match events for this game.'}</TabEmpty>;
  }
  return (
    <div className="card overflow-hidden">
      {d.events.map((e, i) =>
        e.kind === 'marker' ? (
          <div key={i} className="flex items-center gap-3 px-4 py-2.5 border-t border-sep first:border-0 text-[12px] font-medium text-muted">
            <span className="flex-1 h-px bg-sep" />
            {e.secondary}
            <span className="flex-1 h-px bg-sep" />
          </div>
        ) : (
          <div key={i} className={cx('flex items-center gap-3 px-4 py-3 border-t border-sep first:border-0', e.side === 'away' && 'flex-row-reverse text-right')}>
            <span className="w-11 shrink-0 text-[14px] font-medium tabular-nums text-muted">{e.minute}</span>
            <EventIcon kind={e.kind} />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-medium truncate">{e.player ?? '—'}</p>
              {e.secondary && <p className="text-[13px] text-muted truncate">{e.secondary}</p>}
            </div>
          </div>
        ),
      )}
    </div>
  );
}

function Lineups({ d }: { d: FootballDetail }) {
  const [side, setSide] = useState<SideKey>('home');
  if (!d.lineups.length) {
    return <TabEmpty>{d.match.status.kind === 'scheduled' ? 'Line-ups are usually confirmed about an hour before kick-off.' : 'ESPN hasn’t published line-ups for this match.'}</TabEmpty>;
  }
  const lu: Lineup | undefined = d.lineups.find((l) => l.side === side);
  const list = (players: Lineup['starters']) => (
    <div className="card overflow-hidden">
      {players.map((p, i) => (
        <div key={i} className="flex items-center gap-3 px-4 h-12 border-t border-sep first:border-0">
          <span className="w-6 text-right text-[14px] tabular-nums text-muted">{p.number}</span>
          <span className="flex-1 min-w-0 truncate text-[15px] font-medium">{p.name}</span>
          {p.subbedOut && <span className="text-[12px] font-medium text-danger">Off</span>}
          {p.subbedIn && <span className="text-[12px] font-medium text-live">On</span>}
          {p.position && <span className="w-9 text-right text-[13px] text-muted">{p.position}</span>}
        </div>
      ))}
    </div>
  );
  return (
    <div>
      <TeamToggle match={d.match} value={side} onChange={setSide} />
      {lu ? (
        <>
          <div className="flex items-baseline justify-between px-1 mb-2.5">
            <h3 className="text-[15px] font-semibold">Starting XI</h3>
            {lu.formation && <span className="text-[15px] font-medium tabular-nums text-muted">{lu.formation}</span>}
          </div>
          {list(lu.starters)}
          {lu.subs.length > 0 && (
            <>
              <Heading>Substitutes</Heading>
              {list(lu.subs)}
            </>
          )}
        </>
      ) : (
        <TabEmpty>No line-up published for {d.match[side].team.short}.</TabEmpty>
      )}
    </div>
  );
}

function Table({ d }: { d: FootballDetail }) {
  const q = usePoll<StandingsResponse>(`/api/standings/${d.match.comp}`, () => 10 * 60_000);
  if (!q.data) return q.error ? <TabEmpty>The table isn’t available. {q.error.message}</TabEmpty> : <BlockSkeleton />;
  const ids = new Set([d.match.home.team.id, d.match.away.team.id]);
  const groups = q.data.groups.filter((g) => g.rows.some((r) => ids.has(r.team.id)));
  const show = groups.length ? groups : q.data.groups;
  return (
    <div>
      {show.map((g) => (
        <Fragment key={g.name}>
          {show.length > 1 && <Heading>{g.name}</Heading>}
          <StandingsTable group={g} sport="soccer" highlight={ids} />
        </Fragment>
      ))}
      <ZoneLegend groups={show} />
    </div>
  );
}

export const footballTabs = (d: FootballDetail) =>
  [
    { id: 'overview', label: 'Overview', render: () => <Overview d={d} /> },
    { id: 'stats', label: 'Stats', render: () => (d.stats.length ? <StatCompare rows={d.stats} match={d.match} /> : <TabEmpty>{d.match.status.kind === 'scheduled' ? 'Match stats will appear once the game starts.' : 'ESPN hasn’t published stats for this match.'}</TabEmpty>) },
    { id: 'lineups', label: 'Line-ups', render: () => <Lineups d={d} /> },
    ...(d.hasTable ? [{ id: 'table', label: 'Table', render: () => <Table d={d} /> }] : []),
  ];


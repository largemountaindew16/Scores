import { Fragment, useState } from 'react';
import type { BasketballDetail, NflDetail, SideKey } from '../../../shared/types';
import { TeamLogo } from '../../components/Logos';
import { DataTable, LineScore, StatCompare } from '../../components/Tables';
import { cx } from '../../lib/format';
import { periodLabel } from './period';
import { Heading, Leaders, TabEmpty, TeamToggle } from './shared';

function Players({ d }: { d: BasketballDetail | NflDetail }) {
  const [side, setSide] = useState<SideKey>('home');
  const tables = d.players[side];
  return (
    <div>
      <TeamToggle match={d.match} value={side} onChange={setSide} />
      {tables.length ? tables.map((t, i) => <DataTable key={i} table={t} showTitle={d.sport === 'nfl'} />) : <TabEmpty>{d.match.status.kind === 'scheduled' ? 'Player stats will appear once the game starts.' : 'ESPN hasn’t published player stats for this game.'}</TabEmpty>}
    </div>
  );
}

function TeamStats({ d }: { d: BasketballDetail | NflDetail }) {
  return d.teamStats.length ? <StatCompare rows={d.teamStats} match={d.match} /> : <TabEmpty>{d.match.status.kind === 'scheduled' ? 'Team stats will appear once the game starts.' : 'ESPN hasn’t published team stats for this game.'}</TabEmpty>;
}

function NbaOverview({ d }: { d: BasketballDetail }) {
  const started = d.match.home.score !== null;
  return (
    <div>
      <Heading>Scoring</Heading>
      {started ? <LineScore match={d.match} /> : <TabEmpty>The quarter-by-quarter score will appear at tip-off.</TabEmpty>}
      {d.leaders.length > 0 && (
        <>
          <Heading>{started ? 'Top performers' : 'Season leaders'}</Heading>
          <Leaders leaders={d.leaders} match={d.match} />
        </>
      )}
    </div>
  );
}

function NflOverview({ d }: { d: NflDetail }) {
  const started = d.match.home.score !== null;
  const byPeriod = new Map<number, NflDetail['scoringPlays']>();
  for (const p of d.scoringPlays) byPeriod.set(p.period, [...(byPeriod.get(p.period) ?? []), p]);
  const possessing = d.match.home.possession ? d.match.home : d.match.away.possession ? d.match.away : null;
  return (
    <div>
      {d.match.situation && (
        <div className="card mb-6 px-4 py-3.5 flex items-center gap-3">
          {possessing && <TeamLogo team={possessing.team} sport="nfl" size={24} />}
          <div>
            <p className="text-[15px] font-semibold">{d.match.situation}</p>
            {possessing && <p className="text-[13px] text-muted">{possessing.team.short} ball</p>}
          </div>
        </div>
      )}
      <Heading>Scoring</Heading>
      {started ? <LineScore match={d.match} /> : <TabEmpty>The quarter-by-quarter score will appear at kick-off.</TabEmpty>}
      {d.scoringPlays.length > 0 && (
        <>
          <Heading>Scoring plays</Heading>
          <div className="card overflow-hidden">
            {[...byPeriod].map(([period, plays], gi) => (
              <Fragment key={period}>
                <p className={cx('px-4 pt-3 pb-1 text-[12px] font-medium text-muted', gi > 0 && 'border-t border-sep')}>{periodLabel(period)}</p>
                {plays.map((p, i) => {
                  const team = p.side ? d.match[p.side].team : null;
                  return (
                    <div key={i} className="flex items-start gap-3 px-4 py-3">
                      {team ? <TeamLogo team={team} sport="nfl" size={22} /> : <span className="w-[22px]" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold">
                          {p.type}
                          <span className="ml-2 font-normal text-muted tabular-nums">{p.clock}</span>
                        </p>
                        <p className="mt-0.5 text-[13px] leading-[18px] text-muted">{p.text}</p>
                      </div>
                      <span className="shrink-0 text-[14px] font-semibold tabular-nums">
                        {p.homeScore}–{p.awayScore}
                      </span>
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </>
      )}
      {d.leaders.length > 0 && (
        <>
          <Heading>{started ? 'Top performers' : 'Season leaders'}</Heading>
          <Leaders leaders={d.leaders} match={d.match} />
        </>
      )}
    </div>
  );
}

export const nbaTabs = (d: BasketballDetail) => [
  { id: 'overview', label: 'Overview', render: () => <NbaOverview d={d} /> },
  { id: 'players', label: 'Players', render: () => <Players d={d} /> },
  { id: 'team', label: 'Team stats', render: () => <TeamStats d={d} /> },
];

export const nflTabs = (d: NflDetail) => [
  { id: 'overview', label: 'Overview', render: () => <NflOverview d={d} /> },
  { id: 'players', label: 'Players', render: () => <Players d={d} /> },
  { id: 'team', label: 'Team stats', render: () => <TeamStats d={d} /> },
];

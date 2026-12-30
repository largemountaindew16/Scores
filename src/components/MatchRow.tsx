import { memo } from 'react';
import { COMP_BY_ID, type Sport } from '../../shared/competitions';
import type { Match, Side } from '../../shared/types';
import { cx, kickoff, statusText } from '../lib/format';
import { useChanged } from '../lib/hooks';
import { TeamLogo } from './Logos';

function TeamLine({ side, sport, dim, showRecord }: { side: Side; sport: Sport; dim: boolean; showRecord: boolean }) {
  const flash = useChanged(side.score);
  return (
    <div className="flex items-center gap-3 min-w-0 h-7">
      <TeamLogo team={side.team} sport={sport} size={26} />
      <span className={cx('truncate text-[16px] font-medium tracking-[-0.01em]', dim ? 'text-muted' : 'text-fg')}>{side.team.short}</span>
      {side.possession && <span className="poss-dot" title="Possession" />}
      {showRecord && side.team.record && <span className="shrink-0 text-[13px] text-muted tabular-nums">{side.team.record}</span>}
      <span className="flex-1" />
      {side.score !== null && (
        <span className={cx('shrink-0 text-right tabular-nums text-[21px] font-semibold tracking-[-0.02em] min-w-[1.4em]', dim ? 'text-muted' : 'text-fg', flash && 'score-flash')}>
          {side.shootout && <span className="mr-1 text-[13px] font-medium text-muted">({side.shootout})</span>}
          {side.score}
        </span>
      )}
    </div>
  );
}

function StatusCell({ m }: { m: Match }) {
  const st = m.status;
  if (st.kind === 'live' || st.kind === 'halftime') {
    return (
      <div className="flex flex-col items-center justify-center gap-1 text-live">
        {st.kind === 'live' ? <span className="live-dot" /> : <span className="w-1.5 h-1.5 rounded-full bg-live/60" />}
        <span className="text-[15px] font-semibold tabular-nums leading-tight">{st.label}</span>
        {st.sublabel && <span className="text-[13px] font-medium tabular-nums text-live/80">{st.sublabel}</span>}
      </div>
    );
  }
  if (st.kind === 'final') {
    return (
      <div className="flex flex-col items-center justify-center text-muted">
        <span className="text-[14px] font-medium">{st.label}</span>
        {st.sublabel && <span className="text-[12px]">{st.sublabel}</span>}
      </div>
    );
  }
  if (st.kind === 'scheduled') {
    return <span className="text-[16px] font-semibold tabular-nums text-fg">{m.timeTbd ? 'TBC' : kickoff(m.start)}</span>;
  }
  return <span className="text-[12px] font-semibold text-warn leading-tight text-center">{st.label}</span>;
}

export const MatchRow = memo(function MatchRow({ m, onOpen, showComp }: { m: Match; onOpen: (m: Match) => void; showComp?: boolean }) {
  const done = m.status.kind === 'final';
  const decided = done && m.home.winner !== m.away.winner;
  const pre = m.home.score === null;
  const label = `${m.home.team.name} ${m.home.score ?? ''} against ${m.away.team.name} ${m.away.score ?? ''}, ${m.status.kind === 'scheduled' ? `kick-off ${kickoff(m.start)}` : statusText(m.status, m.sport)}`;
  return (
    <button onClick={() => onOpen(m)} aria-label={label} className="press w-full text-left flex items-stretch pl-4 pr-1 py-3.5">
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
        {showComp && <span className="text-[12px] font-medium text-muted -mb-0.5">{COMP_BY_ID[m.comp].name}</span>}
        <TeamLine side={m.home} sport={m.sport} dim={decided && !m.home.winner} showRecord={pre && m.sport !== 'soccer'} />
        <TeamLine side={m.away} sport={m.sport} dim={decided && !m.away.winner} showRecord={pre && m.sport !== 'soccer'} />
        {m.note && <span className="text-[12px] text-muted truncate">{m.note}</span>}
      </div>
      <div className="w-px bg-sep my-1 ml-3" aria-hidden />
      <div className="w-[68px] shrink-0 grid place-items-center">
        <StatusCell m={m} />
      </div>
    </button>
  );
});

export function RowSeparator() {
  return <div className="h-px bg-sep ml-[54px]" aria-hidden />;
}

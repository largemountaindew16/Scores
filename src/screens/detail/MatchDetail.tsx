import { useEffect, useMemo, useRef, useState } from 'react';
import { COMP_BY_ID, type CompetitionId } from '../../../shared/competitions';
import type { FootballEvent, Match, MatchDetail, SideKey } from '../../../shared/types';
import { Notice, Segmented } from '../../components/Controls';
import { BackIcon } from '../../components/Icons';
import { TeamLogo } from '../../components/Logos';
import { BlockSkeleton, EmptyState, PillButton, UpdatedLine } from '../../components/States';
import { clockTime, cx, isLive, kickoff, matchWhen, statusText } from '../../lib/format';
import { useChanged } from '../../lib/hooks';
import { usePoll } from '../../lib/poll';
import { Scorers, footballTabs } from './Football';
import { nbaTabs, nflTabs } from './UsSports';

export interface MatchRef {
  comp: CompetitionId;
  id: string;
}

function every(d?: MatchDetail) {
  const k = d?.match.status.kind;
  if (k === 'live' || k === 'halftime') return 20_000;
  if (k === 'scheduled' || k === 'delayed') return 60_000;
  return 0;
}

const wide = (m: Match) => Math.max(m.home.score?.length ?? 0, m.away.score?.length ?? 0) >= 3;

function HeroTeam({ m, side }: { m: Match; side: SideKey }) {
  const s = m[side];
  return (
    <div className="flex flex-col items-center text-center min-w-0">
      <TeamLogo team={s.team} sport={m.sport} size={wide(m) ? 52 : 64} />
      <p className="mt-3 text-[15px] leading-5 font-semibold tracking-[-0.01em] line-clamp-2 break-words">{m.sport === 'soccer' ? s.team.name : s.team.short}</p>
      {m.sport !== 'soccer' && s.team.record && <p className="mt-0.5 text-[12px] text-muted tabular-nums">{s.team.record}</p>}
    </div>
  );
}

function HeroScore({ m }: { m: Match }) {
  const live = isLive(m);
  const flash = useChanged(`${m.home.score}-${m.away.score}`);
  if (m.home.score === null) {
    const special = m.status.kind === 'postponed' || m.status.kind === 'cancelled' || m.status.kind === 'delayed';
    return (
      <div className="flex flex-col items-center pt-4">
        <span className={cx('text-[32px] font-bold tabular-nums tracking-[-0.03em] leading-none', special && 'text-muted line-through decoration-2')}>{m.timeTbd ? 'TBC' : kickoff(m.start)}</span>
        <span className={cx('mt-2 text-[13px] font-medium', special ? 'text-warn' : 'text-muted')}>{special ? m.status.label : 'Kick-off, UK time'}</span>
      </div>
    );
  }
  const dim = (s: SideKey) => m.status.kind === 'final' && m.home.winner !== m.away.winner && !m[s].winner;
  return (
    <div className="flex flex-col items-center pt-3">
      <div className={cx('flex items-center font-bold tabular-nums tracking-[-0.04em] leading-none', wide(m) ? 'text-[36px]' : 'text-[46px]', flash && 'score-flash')}>
        <span className={dim('home') ? 'text-muted' : ''}>{m.home.score}</span>
        <span className={cx('text-faint font-medium', wide(m) ? 'mx-1.5' : 'mx-2.5')}>–</span>
        <span className={dim('away') ? 'text-muted' : ''}>{m.away.score}</span>
      </div>
      {(m.home.shootout || m.away.shootout) && (
        <span className="mt-1.5 text-[13px] text-muted tabular-nums">
          Penalties {m.home.shootout}–{m.away.shootout}
        </span>
      )}
      <span className={cx('mt-2.5 flex items-center gap-1.5 text-[14px] font-semibold', live ? 'text-live' : m.status.kind === 'final' ? 'text-muted' : 'text-warn')}>
        {m.status.kind === 'live' && <span className="live-dot" />}
        {statusText(m.status, m.sport)}
      </span>
    </div>
  );
}

export function MatchDetailScreen({ refm, initial, onClose }: { refm: MatchRef; initial?: Match; onClose: () => void }) {
  const q = usePoll<MatchDetail>(`/api/match/${refm.comp}/${refm.id}`, every);
  const d = q.data;
  const m = d?.match ?? initial;
  const [tab, setTab] = useState('overview');
  const [closing, setClosing] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.focus({ preventScroll: true });
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const tabs = useMemo(() => (d ? (d.sport === 'soccer' ? footballTabs(d) : d.sport === 'nba' ? nbaTabs(d) : nflTabs(d)) : []), [d]);
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];

  const close = () => {
    setClosing(true);
    window.setTimeout(onClose, 180);
  };

  const events: FootballEvent[] = d?.sport === 'soccer' ? d.events : [];

  return (
    <div
      ref={scroller}
      role="dialog"
      tabIndex={-1}
      aria-modal="true"
      aria-label={m ? `${m.home.team.name} v ${m.away.team.name}` : 'Match'}
      className={cx('fixed inset-0 z-40 bg-bg overflow-y-auto overscroll-contain outline-none', closing ? 'sheet-out' : 'sheet-in')}
      onKeyDown={(e) => e.key === 'Escape' && close()}
    >
      <div className="glass sticky top-0 z-10 safe-top border-b border-sep">
        <div className="max-w-[640px] mx-auto h-12 px-1.5 flex items-center">
          <button onClick={close} aria-label="Back" className="w-11 h-11 grid place-items-center rounded-full press">
            <BackIcon className="w-[22px] h-[22px]" />
          </button>
          <span className="flex-1 text-center text-[15px] font-semibold truncate">{COMP_BY_ID[refm.comp].name}</span>
          <span className="w-11" />
        </div>
      </div>

      <div className="max-w-[640px] mx-auto px-4 pb-16">
        {m ? (
          <section className="pt-6 pb-2">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 items-start">
              <HeroTeam m={m} side="home" />
              <HeroScore m={m} />
              <HeroTeam m={m} side="away" />
            </div>
            {events.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-6">
                <Scorers events={events} side="home" />
                <Scorers events={events} side="away" />
              </div>
            )}
            <div className="mt-6 text-center text-[13px] leading-[19px] text-muted">
              <p>{matchWhen(m.start)}</p>
              {m.venue && <p>{m.venue}</p>}
              {m.note && <p className="mt-1 text-fg/80">{m.note}</p>}
            </div>
          </section>
        ) : (
          !q.error && (
            <div className="pt-8 flex justify-between items-center px-4">
              <span className="skel w-16 h-16 rounded-full" />
              <span className="skel w-24 h-10" />
              <span className="skel w-16 h-16 rounded-full" />
            </div>
          )
        )}

        {q.error && !d && (
          <EmptyState title="Match details aren’t available" body={q.error.message} action={<PillButton onClick={q.refresh}>Try again</PillButton>} />
        )}
        {q.error && d && <Notice>Couldn’t update. Showing details from {q.updatedAt ? clockTime(q.updatedAt) : 'earlier'}.</Notice>}
        {d?.stale && !q.error && <Notice>ESPN isn’t responding. Showing details from {clockTime(d.fetchedAt)}.</Notice>}

        {tabs.length > 0 && (
          <div className="sticky z-[5] -mx-4 px-4 py-2.5 mt-3 bg-bg" style={{ top: 'calc(49px + env(safe-area-inset-top, 0px))' }}>
            <Segmented
              label="Match sections"
              value={current?.id ?? null}
              onChange={(v) => {
                setTab(v);
                const top = scroller.current;
                if (top && top.scrollTop > 280) top.scrollTo({ top: 280 });
              }}
              options={tabs.map((t) => ({ value: t.id, label: t.label }))}
            />
          </div>
        )}

        <div className="mt-3">{current ? current.render() : q.loading && <BlockSkeleton rows={5} />}</div>

        {d && <UpdatedLine at={q.updatedAt} refreshing={q.refreshing} onRefresh={q.refresh} note={every(d) === 20_000 ? 'Updates every 20 seconds while live' : undefined} />}
      </div>
    </div>
  );
}

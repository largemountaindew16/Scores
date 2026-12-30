import { Fragment, useEffect, useMemo, useRef } from 'react';
import { COMPETITIONS, COMP_BY_ID, type CompetitionId } from '../../shared/competitions';
import { addDays } from '../../shared/dates';
import type { CompetitionBlock, Match, ScoresResponse } from '../../shared/types';
import { Chips, Notice, Segmented, Spinner } from '../components/Controls';
import { CalendarIcon, ChevronIcon, GearIcon, RefreshIcon } from '../components/Icons';
import { CompLogo } from '../components/Logos';
import { MatchRow, RowSeparator } from '../components/MatchRow';
import { EmptyState, MatchListSkeleton, PillButton, UpdatedLine } from '../components/States';
import { clockTime, cx, isLive, longDay, shortDay } from '../lib/format';
import { usePullToRefresh, useScrolled } from '../lib/hooks';
import { peek, usePoll } from '../lib/poll';
import { favKey, reportHealth, setPrefs, usePrefs } from '../lib/store';

const LIVE_MS = 20_000;
const SOON_MS = 60_000;
const IDLE_MS = 5 * 60_000;

/** Poll fast only while something is live or about to start. */
function interval(d?: ScoresResponse) {
  if (!d) return SOON_MS;
  const all = d.blocks.flatMap((b) => b.matches);
  if (all.some(isLive)) return LIVE_MS;
  const now = Date.now();
  if (all.some((m) => (m.status.kind === 'scheduled' || m.status.kind === 'delayed') && Date.parse(m.start) - now < 20 * 60_000 && now - Date.parse(m.start) < 3 * 3600_000)) return SOON_MS;
  return IDLE_MS;
}

const chipOptions = [{ value: 'all' as const, label: 'All' }, ...COMPETITIONS.map((c) => ({ value: c.id, label: c.name }))];
const scoresUrl = (date: string) => `/api/scores?date=${date}`;

const order = (a: Match, b: Match) => Number(isLive(b)) - Number(isLive(a)) || Date.parse(a.start) - Date.parse(b.start);

export function ScoresScreen({ active, today, date, setDate, onOpen, onSettings }: {
  active: boolean;
  today: string;
  date: string;
  setDate: (d: string) => void;
  onOpen: (m: Match) => void;
  onSettings: () => void;
}) {
  const prefs = usePrefs();
  const scrolled = useScrolled();
  const q = usePoll<ScoresResponse>(scoresUrl(date), interval, active);
  const { pull, busy } = usePullToRefresh(q.refresh, active);
  const pickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (q.data && q.data.date === today) reportHealth(q.data.blocks, q.data.source);
  }, [q.data, today]);

  const favs = useMemo(() => new Set(prefs.favourites.map((f) => f.key)), [prefs.favourites]);
  const isFav = (m: Match) => favs.has(favKey(m.sport, m.home.team.id)) || favs.has(favKey(m.sport, m.away.team.id));

  const view = useMemo(() => {
    if (!q.data) return null;
    const blocks = q.data.blocks.filter((b) => prefs.comp === 'all' || b.id === prefs.comp);
    const yours = blocks.flatMap((b) => b.matches.filter(isFav)).sort(order);
    const sections = blocks
      .map((b) => ({ ...b, matches: b.matches.filter((m) => !isFav(m)).sort(order) }))
      .filter((b) => !b.ok || b.matches.length > 0);
    const total = blocks.reduce((n, b) => n + b.matches.length, 0);
    const failed = blocks.filter((b) => !b.ok);
    const stale = blocks.filter((b) => b.ok && b.stale);
    return { blocks, yours, sections, total, failed, stale };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data, prefs.comp, favs]);

  // Live count always reflects today, whichever day is on screen.
  const todayData = date === today ? q.data : peek<ScoresResponse>(scoresUrl(today));
  const liveCount = todayData ? todayData.blocks.reduce((n, b) => n + b.matches.filter(isLive).length, 0) : 0;
  // When the service worker answers offline, the data's own timestamp is the truthful one.
  const dataTime = q.fromCache ? q.data?.generatedAt : q.updatedAt;
  const anyLiveOnScreen = !!view?.blocks.some((b) => b.matches.some(isLive));

  const toggle = (id: string) =>
    setPrefs((p) => ({ collapsed: p.collapsed.includes(id) ? p.collapsed.filter((c) => c !== id) : [...p.collapsed, id] }));

  const dayOption = date === addDays(today, -1) ? 'y' : date === today ? 't' : date === addDays(today, 1) ? 'n' : null;
  const compName = prefs.comp === 'all' ? null : COMP_BY_ID[prefs.comp].name;
  const noun = prefs.comp === 'nba' || prefs.comp === 'nfl' ? 'games' : 'matches';

  const openPicker = () => {
    const el = pickerRef.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.click();
    }
  };

  return (
    <div>
      <header className={cx('glass sticky top-0 z-20 safe-top transition-[border-color] border-b', scrolled ? 'border-sep' : 'border-transparent')}>
        <div className="max-w-[640px] mx-auto h-12 pl-4 pr-1.5 flex items-center gap-1">
          <span className="wordmark">SCORES</span>
          {q.data?.source === 'fixtures' && <span className="ml-2 text-[11px] font-semibold text-warn bg-warn/15 rounded-full px-2 py-0.5">Test data</span>}
          <span className="flex-1" />
          {liveCount > 0 && !q.fromCache && (
            <button
              onClick={() => {
                setDate(today);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[13px] font-semibold text-live press"
              aria-label={`${liveCount} live now. Show today`}
            >
              <span className="live-dot" />
              {liveCount} live
            </button>
          )}
          <button onClick={onSettings} aria-label="Settings" className="w-10 h-10 grid place-items-center rounded-full text-muted press">
            <GearIcon className="w-[21px] h-[21px]" />
          </button>
        </div>
        <div className="max-w-[640px] mx-auto">
          <Chips options={chipOptions} value={prefs.comp} onChange={(v) => setPrefs({ comp: v as 'all' | CompetitionId })} label="Competition" />
        </div>
      </header>

      <div className="overflow-hidden grid place-items-center text-muted" style={{ height: pull, transition: pull === 0 || busy ? 'height .25s ease' : undefined }} aria-hidden={!busy}>
        {busy ? <Spinner className="w-5 h-5" /> : <RefreshIcon className="w-5 h-5" style={{ transform: `rotate(${pull * 3.2}deg)`, opacity: Math.min(1, pull / 60) }} />}
      </div>

      <main className="max-w-[640px] mx-auto px-4 pb-nav">
        <h1 className="pt-3 text-[clamp(24px,7vw,30px)] leading-tight font-bold tracking-[-0.028em]">{longDay(today)}</h1>

        <div className="mt-4 flex items-center gap-2">
          <Segmented
            className="flex-1"
            label="Day"
            value={dayOption}
            onChange={(v) => setDate(v === 'y' ? addDays(today, -1) : v === 't' ? today : addDays(today, 1))}
            options={[
              { value: 'y', label: 'Yesterday' },
              { value: 't', label: 'Today' },
              { value: 'n', label: 'Tomorrow' },
            ]}
          />
          <button
            onClick={openPicker}
            aria-label="Choose a date"
            className={cx('relative h-9 shrink-0 rounded-full flex items-center gap-1.5 text-[14px] font-medium transition-colors', dayOption ? 'w-9 justify-center bg-seg text-muted' : 'px-3.5 bg-chip text-chip-fg')}
          >
            <CalendarIcon className="w-[18px] h-[18px]" />
            {!dayOption && shortDay(date)}
          </button>
          <input
            ref={pickerRef}
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="absolute w-px h-px opacity-0 pointer-events-none"
            tabIndex={-1}
            aria-hidden
          />
        </div>

        {q.fromCache && <Notice>You’re offline. These scores are from {dataTime ? clockTime(dataTime) : 'an earlier visit'} and aren’t updating.</Notice>}
        {q.error && q.data && <Notice>Couldn’t update. {q.error.message} Showing scores from {q.updatedAt ? clockTime(q.updatedAt) : 'earlier'}.</Notice>}
        {view && view.stale.length > 0 && !q.fromCache && (
          <Notice>
            ESPN isn’t responding for {view.stale.map((b) => COMP_BY_ID[b.id].name).join(', ')}. Showing the last scores received.
          </Notice>
        )}

        {q.loading && !q.data && <MatchListSkeleton sections={prefs.comp === 'all' ? 3 : 1} />}

        {!q.data && q.error && (
          <EmptyState
            icon={<RefreshIcon />}
            title="Scores aren’t available"
            body={q.error.message}
            action={<PillButton onClick={q.refresh}>Try again</PillButton>}
          />
        )}

        {view && view.total === 0 && view.failed.length === 0 && (
          <EmptyState
            icon={<CalendarIcon />}
            title={`No ${noun} ${dayOption === 't' ? 'today' : dayOption === 'y' ? 'yesterday' : dayOption === 'n' ? 'tomorrow' : 'on this day'}`}
            body={`There are no ${compName ? `${compName} ` : ''}${noun} on ${longDay(date)}${compName ? '' : ' across your six competitions'}.`}
            action={date !== today ? <PillButton onClick={() => setDate(today)}>Back to today</PillButton> : undefined}
          />
        )}

        {view && view.yours.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center gap-2.5 px-1 mb-2.5 min-h-8">
              <span className="text-[17px] font-semibold tracking-[-0.01em]">Your teams</span>
            </div>
            <div className="card overflow-hidden">
              {view.yours.map((m, i) => (
                <Fragment key={m.id}>
                  {i > 0 && <RowSeparator />}
                  <MatchRow m={m} onOpen={onOpen} showComp={prefs.comp === 'all'} />
                </Fragment>
              ))}
            </div>
          </section>
        )}

        {view && view.blocks.length > 1 && view.failed.length === view.blocks.length && (
          <EmptyState
            icon={<RefreshIcon />}
            title="Scores aren’t available right now"
            body={`${view.failed[0].error ?? 'The data source isn’t responding'}. Scores will appear as soon as it’s back.`}
            action={<PillButton onClick={q.refresh}>Try again</PillButton>}
          />
        )}

        {!(view && view.blocks.length > 1 && view.failed.length === view.blocks.length) && view?.sections.map((b) => (
          <CompetitionSection key={b.id} block={b} collapsed={prefs.collapsed.includes(b.id)} onToggle={() => toggle(b.id)} onOpen={onOpen} onRetry={q.refresh} />
        ))}

        {q.data && !(view && view.failed.length === view.blocks.length) && (
          <UpdatedLine
            at={dataTime}
            refreshing={q.refreshing}
            onRefresh={q.refresh}
            note={q.fromCache ? 'Offline' : anyLiveOnScreen ? 'Live scores update every 20 seconds' : 'Data from ESPN'}
          />
        )}
      </main>
    </div>
  );
}

function CompetitionSection({ block, collapsed, onToggle, onOpen, onRetry }: {
  block: CompetitionBlock;
  collapsed: boolean;
  onToggle: () => void;
  onOpen: (m: Match) => void;
  onRetry: () => void;
}) {
  const def = COMP_BY_ID[block.id];
  const live = block.matches.filter(isLive).length;
  return (
    <section className="mt-6">
      <button onClick={onToggle} aria-expanded={!collapsed} className="w-full flex items-center gap-2.5 px-1 mb-2.5 min-h-8 text-left">
        <CompLogo id={block.id} logo={block.logo} logoDark={block.logoDark} size={22} />
        <span className="text-[17px] font-semibold tracking-[-0.01em]">{def.name}</span>
        {live > 0 && <span className="text-[13px] font-semibold text-live">{live} live</span>}
        <span className="flex-1" />
        {collapsed && block.ok && <span className="text-[13px] text-muted tabular-nums">{block.matches.length}</span>}
        <ChevronIcon className={cx('w-[18px] h-[18px] text-faint transition-transform duration-300', collapsed && '-rotate-90')} />
      </button>
      <div className="expander" data-open={!collapsed}>
        <div>
          <div className="card overflow-hidden">
            {block.ok ? (
              block.matches.map((m, i) => (
                <Fragment key={m.id}>
                  {i > 0 && <RowSeparator />}
                  <MatchRow m={m} onOpen={onOpen} />
                </Fragment>
              ))
            ) : (
              <div className="flex items-center gap-3 px-4 py-4">
                <p className="flex-1 text-[14px] leading-5 text-muted">
                  {def.name} scores couldn’t be loaded. {block.error}.
                </p>
                <button onClick={onRetry} className="shrink-0 h-8 px-3.5 rounded-full bg-raised text-[13px] font-medium">
                  Retry
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

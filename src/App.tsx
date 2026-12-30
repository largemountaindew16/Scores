import { useCallback, useEffect, useRef, useState } from 'react';
import { isCompetitionId } from '../shared/competitions';
import type { Match } from '../shared/types';
import { BottomNav, type Tab } from './components/BottomNav';
import { useResolvedTheme, useToday } from './lib/hooks';
import { FavouritesScreen } from './screens/Favourites';
import { ScoresScreen } from './screens/Scores';
import { SettingsScreen } from './screens/Settings';
import { StandingsScreen } from './screens/Standings';
import { MatchDetailScreen, type MatchRef } from './screens/detail/MatchDetail';

const parseHash = (): MatchRef | null => {
  const m = /^#match-([a-z]+)-(\d+)$/.exec(location.hash);
  return m && isCompetitionId(m[1]) ? { comp: m[1], id: m[2] } : null;
};

export function App() {
  const theme = useResolvedTheme();
  const today = useToday();
  const [tab, setTab] = useState<Tab>('scores');
  const [visited, setVisited] = useState<Set<Tab>>(() => new Set(['scores']));
  const [date, setDate] = useState(today);
  const [detail, setDetail] = useState<{ ref: MatchRef; initial?: Match } | null>(() => {
    const ref = parseHash();
    return ref ? { ref } : null;
  });
  const scrollPos = useRef<Partial<Record<Tab, number>>>({});
  const lastToday = useRef(today);

  // Follow the calendar over midnight if the user was looking at "today".
  useEffect(() => {
    if (lastToday.current !== today) {
      setDate((d) => (d === lastToday.current ? today : d));
      lastToday.current = today;
    }
  }, [today]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0d0f' : '#f2f2f6');
  }, [theme]);

  // Android back button closes the match screen.
  useEffect(() => {
    const onPop = () => {
      const ref = parseHash();
      setDetail((d) => (ref ? d ?? { ref } : null));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = useCallback((m: Match) => {
    history.pushState({ match: true }, '', `#match-${m.comp}-${m.id}`);
    setDetail({ ref: { comp: m.comp, id: m.id }, initial: m });
  }, []);

  const close = useCallback(() => {
    if (history.state?.match) history.back();
    else {
      history.replaceState(null, '', location.pathname + location.search);
      setDetail(null);
    }
  }, []);

  const switchTab = (t: Tab) => {
    if (t === tab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollPos.current[tab] = window.scrollY;
    setTab(t);
    setVisited((v) => new Set(v).add(t));
    requestAnimationFrame(() => window.scrollTo(0, scrollPos.current[t] ?? 0));
  };

  return (
    <>
      <div hidden={tab !== 'scores'}>
        <ScoresScreen active={tab === 'scores' && !detail} today={today} date={date} setDate={setDate} onOpen={open} onSettings={() => switchTab('settings')} />
      </div>
      {visited.has('standings') && (
        <div hidden={tab !== 'standings'}>
          <StandingsScreen active={tab === 'standings'} />
        </div>
      )}
      {visited.has('favourites') && (
        <div hidden={tab !== 'favourites'}>
          <FavouritesScreen active={tab === 'favourites'} />
        </div>
      )}
      {visited.has('settings') && <div hidden={tab !== 'settings'}>{<SettingsScreen />}</div>}
      <BottomNav tab={tab} onChange={switchTab} />
      {detail && <MatchDetailScreen key={`${detail.ref.comp}-${detail.ref.id}`} refm={detail.ref} initial={detail.initial} onClose={close} />}
    </>
  );
}

import { useMemo, useState } from 'react';
import { FAVOURITE_SOURCES, COMP_BY_ID, type CompetitionId } from '../../shared/competitions';
import type { TeamsResponse } from '../../shared/types';
import { PageTitle, Segmented } from '../components/Controls';
import { SearchIcon, StarIcon } from '../components/Icons';
import { TeamLogo } from '../components/Logos';
import { BlockSkeleton, EmptyState, PillButton } from '../components/States';
import { cx } from '../lib/format';
import { usePoll } from '../lib/poll';
import { favKey, setPrefs, toggleFavourite, usePrefs, type FavTeam } from '../lib/store';

const SPORT_LABEL = { soccer: 'Premier League', nba: 'NBA', nfl: 'NFL' } as const;

export function FavouritesScreen({ active }: { active: boolean }) {
  const prefs = usePrefs();
  const comp = prefs.favComp;
  const sport = COMP_BY_ID[comp].sport;
  const q = usePoll<TeamsResponse>(active || prefs.favourites.length ? `/api/teams/${comp}` : null, () => 0, active);
  const [query, setQuery] = useState('');
  const favs = new Set(prefs.favourites.map((f) => f.key));

  const teams = useMemo(() => {
    const list = q.data?.comp === comp ? q.data.teams : [];
    const s = query.trim().toLowerCase();
    return s ? list.filter((t) => `${t.name} ${t.short} ${t.abbr}`.toLowerCase().includes(s)) : list;
  }, [q.data, comp, query]);

  return (
    <main className="max-w-[640px] mx-auto px-4 pb-nav safe-top">
      <PageTitle sub="Matches involving your teams appear first in Scores.">Favourites</PageTitle>

      {prefs.favourites.length > 0 && (
        <>
          <h2 className="px-1 mt-7 mb-2.5 text-[17px] font-semibold tracking-[-0.01em]">Following</h2>
          <div className="card overflow-hidden">
            {prefs.favourites.map((f) => (
              <FavRow key={f.key} fav={f} on sub={SPORT_LABEL[f.sport]} />
            ))}
          </div>
        </>
      )}

      <h2 className="px-1 mt-7 mb-2.5 text-[17px] font-semibold tracking-[-0.01em]">Add teams</h2>
      <Segmented
        label="League"
        value={comp}
        onChange={(v) => {
          setPrefs({ favComp: v as CompetitionId });
          setQuery('');
        }}
        options={FAVOURITE_SOURCES.map((s) => ({ value: s.comp, label: s.label }))}
      />
      <label className="mt-3 flex items-center gap-2.5 h-11 px-4 rounded-full bg-surface text-muted focus-within:outline-2 focus-within:outline-fg" style={{ boxShadow: 'var(--c-shadow)' }}>
        <SearchIcon className="w-[18px] h-[18px] shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${SPORT_LABEL[sport]} teams`}
          className="flex-1 min-w-0 bg-transparent outline-none text-[16px] text-fg placeholder:text-muted"
          enterKeyHint="search"
          autoComplete="off"
        />
      </label>

      {!q.data && !q.error && <BlockSkeleton rows={8} />}
      {q.error && !q.data && <EmptyState title="Teams aren’t available" body={q.error.message} action={<PillButton onClick={q.refresh}>Try again</PillButton>} />}
      {q.data && (
        <div className="card overflow-hidden mt-4">
          {teams.length === 0 && <p className="px-4 py-6 text-center text-[15px] text-muted">No teams match “{query}”.</p>}
          {teams.map((t) => {
            const fav: FavTeam = { key: favKey(sport, t.id), sport, id: t.id, name: t.name, abbr: t.abbr, logo: t.logo, logoDark: t.logoDark, color: t.color };
            return <FavRow key={t.id} fav={fav} on={favs.has(fav.key)} />;
          })}
        </div>
      )}
    </main>
  );
}

function FavRow({ fav, on, sub }: { fav: FavTeam; on: boolean; sub?: string }) {
  return (
    <button
      onClick={() => toggleFavourite(fav)}
      aria-pressed={on}
      aria-label={`${on ? 'Unfollow' : 'Follow'} ${fav.name}`}
      className="press w-full flex items-center gap-3 px-4 h-14 border-t border-sep first:border-0 text-left"
    >
      <TeamLogo team={fav} sport={fav.sport} size={30} />
      <span className="flex-1 min-w-0">
        <span className="block truncate text-[16px] font-medium">{fav.name}</span>
        {sub && <span className="block text-[12px] text-muted">{sub}</span>}
      </span>
      <StarIcon filled={on} className={cx('w-[22px] h-[22px] shrink-0 transition-colors', on ? 'text-star' : 'text-faint')} />
    </button>
  );
}

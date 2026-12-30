import { Fragment } from 'react';
import { COMP_BY_ID, type CompetitionId } from '../../shared/competitions';
import type { StandingsResponse } from '../../shared/types';
import { Chips, Notice, PageTitle } from '../components/Controls';
import { RefreshIcon } from '../components/Icons';
import { BlockSkeleton, EmptyState, PillButton, UpdatedLine } from '../components/States';
import { StandingsTable, ZoneLegend } from '../components/Tables';
import { clockTime, cx } from '../lib/format';
import { useScrolled } from '../lib/hooks';
import { usePoll } from '../lib/poll';
import { setPrefs, usePrefs } from '../lib/store';

const OPTIONS: { value: CompetitionId; label: string }[] = [
  { value: 'epl', label: 'Premier League' },
  { value: 'ucl', label: 'Champions League' },
  { value: 'nba', label: 'NBA' },
  { value: 'nfl', label: 'NFL' },
];

export function StandingsScreen({ active }: { active: boolean }) {
  const { standingsComp: comp } = usePrefs();
  const scrolled = useScrolled();
  const q = usePoll<StandingsResponse>(`/api/standings/${comp}`, () => 10 * 60_000, active);
  const sport = COMP_BY_ID[comp].sport;
  const data = q.data?.comp === comp ? q.data : undefined;

  return (
    <div>
      <header className={cx('glass sticky top-0 z-20 safe-top border-b transition-[border-color]', scrolled ? 'border-sep' : 'border-transparent')}>
        <div className="max-w-[640px] mx-auto px-4">
          <PageTitle>Standings</PageTitle>
        </div>
        <div className="max-w-[640px] mx-auto">
          <Chips options={OPTIONS} value={comp} onChange={(v) => setPrefs({ standingsComp: v })} label="Competition" />
        </div>
      </header>
      <main className="max-w-[640px] mx-auto px-4 pb-nav">
        {q.error && data && <Notice>Couldn’t update. Showing the table from {q.updatedAt ? clockTime(q.updatedAt) : 'earlier'}.</Notice>}
        {data?.stale && <Notice>ESPN isn’t responding. Showing the table from {clockTime(data.fetchedAt)}.</Notice>}
        {!data && !q.error && <BlockSkeleton rows={10} />}
        {!data && q.error && <EmptyState icon={<RefreshIcon />} title="Table isn’t available" body={q.error.message} action={<PillButton onClick={q.refresh}>Try again</PillButton>} />}
        {data && (
          <>
            {data.groups.map((g, i) => (
              <Fragment key={`${g.name}-${i}`}>
                {data.groups.length > 1 ? <h2 className="px-1 mt-7 mb-2.5 text-[17px] font-semibold tracking-[-0.01em]">{g.name}</h2> : <div className="h-4" />}
                <StandingsTable group={g} sport={sport} />
              </Fragment>
            ))}
            <ZoneLegend groups={data.groups} />
            <UpdatedLine at={q.updatedAt} refreshing={q.refreshing} onRefresh={q.refresh} note="Data from ESPN" />
          </>
        )}
      </main>
    </div>
  );
}

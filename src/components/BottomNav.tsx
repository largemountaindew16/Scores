import type { ReactElement } from 'react';
import { cx } from '../lib/format';
import { GearIcon, ScoresIcon, StandingsIcon, StarIcon } from './Icons';

export type Tab = 'scores' | 'standings' | 'favourites' | 'settings';

const TABS: { id: Tab; label: string; Icon: (p: { className?: string; filled?: boolean }) => ReactElement }[] = [
  { id: 'scores', label: 'Scores', Icon: ScoresIcon },
  { id: 'standings', label: 'Standings', Icon: StandingsIcon },
  { id: 'favourites', label: 'Favourites', Icon: StarIcon },
  { id: 'settings', label: 'Settings', Icon: GearIcon },
];

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="glass fixed bottom-0 inset-x-0 z-30 border-t border-sep safe-bottom" aria-label="Main">
      <div className="max-w-[640px] mx-auto grid grid-cols-4 h-[60px]">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={cx('flex flex-col items-center justify-center gap-[3px] text-[11px] font-medium transition-colors', tab === id ? 'text-fg' : 'text-faint')}
          >
            <Icon className="w-[23px] h-[23px]" filled={id === 'favourites' && tab === id} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}

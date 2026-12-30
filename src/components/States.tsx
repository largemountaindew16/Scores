import type { ReactNode } from 'react';
import { clockTime, cx } from '../lib/format';
import { RefreshIcon } from './Icons';
import { Spinner } from './Controls';

export function MatchListSkeleton({ sections = 2 }: { sections?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading scores">
      {Array.from({ length: sections }).map((_, s) => (
        <div key={s} className="mt-6">
          <div className="flex items-center gap-2.5 px-1 mb-2.5 h-8">
            <span className="skel w-[22px] h-[22px] rounded-[6px]" />
            <span className="skel h-4 w-32" />
          </div>
          <div className="card overflow-hidden">
            {Array.from({ length: s === 0 ? 3 : 2 }).map((_, i) => (
              <div key={i}>
                {i > 0 && <div className="h-px bg-sep ml-[54px]" />}
                <div className="flex items-center pl-4 pr-1 py-3.5">
                  <div className="flex-1 flex flex-col gap-2">
                    {[0, 1].map((r) => (
                      <div key={r} className="flex items-center gap-3 h-7">
                        <span className="skel w-[26px] h-[26px] rounded-full" />
                        <span className="skel h-3.5" style={{ width: `${r ? 34 : 44}%` }} />
                      </div>
                    ))}
                  </div>
                  <div className="w-px self-stretch bg-sep my-1 ml-3" />
                  <div className="w-[68px] grid place-items-center">
                    <span className="skel h-3.5 w-9" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlockSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="card overflow-hidden mt-4" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={cx('flex items-center gap-3 px-4 h-12', i > 0 && 'border-t border-sep')}>
          <span className="skel w-5 h-3" />
          <span className="skel w-6 h-6 rounded-full" />
          <span className="skel h-3.5 flex-1 max-w-[40%]" />
          <span className="flex-1" />
          <span className="skel h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center px-8 pt-16 pb-10">
      {icon && <div className="w-14 h-14 rounded-full bg-surface grid place-items-center text-muted [&>svg]:w-6 [&>svg]:h-6">{icon}</div>}
      <p className="mt-5 text-[17px] font-semibold tracking-[-0.01em]">{title}</p>
      {body && <p className="mt-1.5 text-[15px] leading-[21px] text-muted max-w-[300px]">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function PillButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="h-10 px-5 rounded-full bg-surface text-[15px] font-medium press" style={{ boxShadow: 'var(--c-shadow)' }}>
      {children}
    </button>
  );
}

export function UpdatedLine({ at, refreshing, onRefresh, note }: { at?: number; refreshing: boolean; onRefresh: () => void; note?: string }) {
  return (
    <div className="mt-8 flex flex-col items-center gap-1">
      <button onClick={onRefresh} disabled={refreshing} className="flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] text-muted press">
        {refreshing ? <Spinner className="w-3.5 h-3.5" /> : <RefreshIcon className="w-3.5 h-3.5" />}
        {refreshing ? 'Updating' : at ? `Updated ${clockTime(at)}` : 'Refresh'}
      </button>
      {note && <p className="text-[12px] text-faint">{note}</p>}
    </div>
  );
}

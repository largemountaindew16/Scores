import type { ReactNode } from 'react';
import type { Leader, Match, SideKey } from '../../../shared/types';
import { Segmented } from '../../components/Controls';
import { TeamLogo } from '../../components/Logos';

export function TabEmpty({ children }: { children: ReactNode }) {
  return <p className="card px-5 py-8 text-center text-[15px] leading-[21px] text-muted">{children}</p>;
}

export function TeamToggle({ match, value, onChange }: { match: Match; value: SideKey; onChange: (s: SideKey) => void }) {
  return (
    <Segmented
      label="Team"
      className="mb-4"
      value={value}
      onChange={onChange}
      options={(['home', 'away'] as const).map((s) => ({
        value: s,
        label: (
          <span className="inline-flex items-center justify-center gap-2 max-w-full">
            <TeamLogo team={match[s].team} sport={match.sport} size={18} />
            <span className="truncate">{match[s].team.short}</span>
          </span>
        ),
      }))}
    />
  );
}

/** Leader per category, home on the left and away on the right. */
export function Leaders({ leaders, match }: { leaders: Leader[]; match: Match }) {
  const cats = [...new Set(leaders.map((l) => l.category))];
  if (!cats.length) return null;
  return (
    <div className="card">
      {cats.map((c, i) => {
        const h = leaders.find((l) => l.category === c && l.side === 'home');
        const a = leaders.find((l) => l.category === c && l.side === 'away');
        return (
          <div key={c} className={i ? 'border-t border-sep' : ''}>
            <p className="pt-3 text-center text-[12px] font-medium text-muted">{c}</p>
            <div className="grid grid-cols-2 gap-4 px-4 pt-1 pb-3.5">
              {[h, a].map((l, k) => (
                <div key={k} className={k ? 'text-right min-w-0' : 'min-w-0'}>
                  {l ? (
                    <>
                      <p className={`flex items-center gap-2 text-[15px] font-semibold min-w-0 ${k ? 'justify-end' : ''}`}>
                        {!k && <TeamLogo team={match.home.team} sport={match.sport} size={18} />}
                        <span className="truncate">{l.name}</span>
                        {k > 0 && <TeamLogo team={match.away.team} sport={match.sport} size={18} />}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-[18px] text-muted tabular-nums">{l.value}</p>
                    </>
                  ) : (
                    <p className="text-[13px] text-faint">–</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <h3 className="px-1 mt-6 mb-2.5 first:mt-0 text-[15px] font-semibold">{children}</h3>;
}

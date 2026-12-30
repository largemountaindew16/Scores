import { useRef, type ReactNode } from 'react';
import { cx } from '../lib/format';

/** Equal-width segmented control with a sliding thumb. `value` may match nothing. */
export function Segmented<T extends string>({ options, value, onChange, label, className }: {
  options: { value: T; label: ReactNode }[];
  value: T | null;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  const idx = options.findIndex((o) => o.value === value);
  return (
    <div role="tablist" aria-label={label} className={cx('relative flex rounded-full bg-seg p-[3px] h-9', className)}>
      <span
        aria-hidden
        className="absolute top-[3px] bottom-[3px] left-[3px] rounded-full bg-seg-on transition-[transform,opacity] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]"
        style={{
          width: `calc((100% - 6px) / ${options.length})`,
          transform: `translateX(${Math.max(idx, 0) * 100}%)`,
          opacity: idx < 0 ? 0 : 1,
          boxShadow: 'var(--c-shadow)',
        }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'relative z-[1] flex-1 min-w-0 truncate px-2 text-[14px] font-medium transition-colors',
            o.value === value ? 'text-fg' : 'text-muted',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Horizontally scrolling filter chips. */
export function Chips<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} role="tablist" aria-label={label} className="no-scrollbar edge-fade flex gap-2 overflow-x-auto px-4 py-2 scroll-px-4">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={on}
            onClick={(e) => {
              onChange(o.value);
              (e.currentTarget as HTMLElement).scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
            }}
            className={cx(
              'shrink-0 h-[34px] px-[14px] rounded-full text-[14px] font-medium whitespace-nowrap transition-colors duration-200',
              on ? 'bg-chip text-chip-fg' : 'bg-surface text-fg/80 press',
            )}
            style={on ? undefined : { boxShadow: 'var(--c-shadow)' }}
          >
            {o.label}
          </button>
        );
      })}
      <span className="w-2 shrink-0" aria-hidden />
    </div>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="pt-3 pb-1">
      <h1 className="text-[28px] leading-[34px] font-bold tracking-[-0.025em]">{children}</h1>
      {sub && <p className="mt-1 text-[15px] text-muted">{sub}</p>}
    </div>
  );
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-1 mt-7 mb-2.5">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{children}</h2>
      {right}
    </div>
  );
}

export function Notice({ children, tone = 'warn', action }: { children: ReactNode; tone?: 'warn' | 'muted'; action?: ReactNode }) {
  return (
    <div
      role="status"
      className={cx(
        'mt-4 flex items-center gap-3 rounded-2xl px-4 py-3 text-[14px] leading-5',
        tone === 'warn' ? 'bg-warn/12 text-warn' : 'bg-surface text-muted',
      )}
    >
      <span className="flex-1">{children}</span>
      {action}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx('spin', className)} aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeOpacity=".2" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

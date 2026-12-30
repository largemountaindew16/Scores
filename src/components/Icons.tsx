import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const ScoresIcon = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3.5" y="5" width="12" height="4.5" rx="2.25" />
    <rect x="3.5" y="14.5" width="12" height="4.5" rx="2.25" />
    <path d="M19.5 5.5v13" />
  </svg>
);
export const StandingsIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="M4 6h.5M4 12h.5M4 18h.5" strokeWidth={2.6} />
  </svg>
);
export const StarIcon = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base} {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
  </svg>
);
export const GearIcon = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);
export const ChevronIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
export const BackIcon = (p: P) => (
  <svg {...base} strokeWidth={2.2} {...p}>
    <path d="m15 5-7 7 7 7" />
  </svg>
);
export const CalendarIcon = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
export const RefreshIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M20 11a8 8 0 1 0-2.3 5.7" />
    <path d="M20 4v7h-7" />
  </svg>
);
export const SearchIcon = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </svg>
);
export const CheckIcon = (p: P) => (
  <svg {...base} strokeWidth={2.2} {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const BallIcon = (p: P) => (
  <svg {...base} strokeWidth={1.6} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m12 8.2 3.4 2.5-1.3 4H9.9l-1.3-4z" fill="currentColor" />
    <path d="M12 8.2V3.6M15.4 10.7l4.3-1.4M14.1 14.7l2.7 3.7M9.9 14.7l-2.7 3.7M8.6 10.7 4.3 9.3" />
  </svg>
);
export const CardIcon = ({ colour, ...p }: P & { colour: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden {...p}>
    <rect x="7.5" y="4.5" width="9" height="15" rx="2" fill={colour} />
  </svg>
);
export const SubIcon = (p: P) => (
  <svg {...base} strokeWidth={2} {...p}>
    <path d="M8 19V6m0 0-3.5 3.5M8 6l3.5 3.5" stroke="var(--c-live)" />
    <path d="M16 5v13m0 0 3.5-3.5M16 18l-3.5-3.5" stroke="var(--c-danger)" />
  </svg>
);
export const MissIcon = (p: P) => (
  <svg {...base} strokeWidth={1.6} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.5 8.5 7 7m0-7-7 7" />
  </svg>
);
export const DownloadIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
  </svg>
);

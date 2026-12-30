import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { COMP_BY_ID, type CompetitionId, type Sport } from '../../shared/competitions';
import type { Team } from '../../shared/types';
import { useResolvedTheme } from '../lib/hooks';

/** ESPN's image resizer serves small PNGs instead of 500px originals. */
function resized(url: string, px: number) {
  try {
    const u = new URL(url);
    if (u.hostname === 'a.espncdn.com' && u.pathname.startsWith('/i/')) return `https://a.espncdn.com/combiner/i?img=${u.pathname}&w=${px}&h=${px}&scale=crop&cquality=80&location=origin`;
  } catch {
    /* not a URL */
  }
  return null;
}

function candidates(urls: (string | undefined)[], size: number) {
  const px = size <= 28 ? 96 : 192;
  const out: string[] = [];
  for (const u of urls) {
    if (!u) continue;
    const r = resized(u, px);
    if (r) out.push(r);
    out.push(u);
  }
  return [...new Set(out)];
}

function Img({ srcs, size, alt, fallback, round = true }: { srcs: string[]; size: number; alt: string; fallback: ReactNode; round?: boolean }) {
  const [i, setI] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const key = srcs.join('|');
  useEffect(() => {
    setI(0);
    setLoaded(false);
  }, [key]);
  if (i >= srcs.length) return <>{fallback}</>;
  return (
    <span
      className={round ? 'relative shrink-0 rounded-full' : 'relative shrink-0 rounded-[6px]'}
      style={{ width: size, height: size, background: loaded ? 'transparent' : 'var(--c-raised)', transition: 'background-color .2s' }}
    >
      <img
        src={srcs[i]}
        alt={alt}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setI((n) => n + 1)}
        className="absolute inset-0 object-contain transition-opacity duration-200"
        style={{ width: size, height: size, opacity: loaded ? 1 : 0 }}
      />
    </span>
  );
}

export function Monogram({ text, size, color }: { text: string; size: number; color?: string }) {
  return (
    <span
      aria-hidden
      className="shrink-0 rounded-full grid place-items-center font-semibold text-white"
      style={{ width: size, height: size, fontSize: Math.max(8, size * 0.34), background: color ?? 'var(--c-raised)', letterSpacing: '-0.02em', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)' }}
    >
      {text.slice(0, 3)}
    </span>
  );
}

export function TeamLogo({ team, sport, size = 26 }: { team: Pick<Team, 'logo' | 'logoDark' | 'abbr' | 'color'>; sport: Sport; size?: number }) {
  const dark = useResolvedTheme() === 'dark';
  const srcs = useMemo(() => {
    const list: (string | undefined)[] = [];
    if (dark) {
      if (team.logoDark) list.push(team.logoDark);
      // ESPN publishes dark-background variants for US leagues under /500-dark/.
      else if (sport !== 'soccer' && team.logo?.includes('/500/')) list.push(team.logo.replace('/500/', '/500-dark/'));
    }
    list.push(team.logo);
    return candidates(list, size);
  }, [dark, team.logo, team.logoDark, sport, size]);
  return <Img srcs={srcs} size={size} alt="" fallback={<Monogram text={team.abbr} size={size} color={team.color} />} />;
}

export function CompLogo({ id, logo, logoDark, size = 22 }: { id: CompetitionId; logo?: string; logoDark?: string; size?: number }) {
  const dark = useResolvedTheme() === 'dark';
  const srcs = useMemo(() => candidates(dark ? [logoDark, logo] : [logo], size), [dark, logo, logoDark, size]);
  const def = COMP_BY_ID[id];
  const fallback = (
    <span aria-hidden className="shrink-0 rounded-[6px]" style={{ width: size, height: size, background: def.accent }} />
  );
  return <Img srcs={srcs} size={size} alt="" fallback={fallback} round={false} />;
}

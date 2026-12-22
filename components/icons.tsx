import { memo } from 'react';
import { ICON_PATHS, type IconName } from '@/lib/icon-paths';
import { portrait, type Face } from '@/lib/portrait';
import type { Source, Stage } from '@/lib/types';

export const Icon = ({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) => (
  <svg
    className={className}
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.35"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] }}
  />
);

const PROGRESS: Partial<Record<Stage, number>> = { contact: 0.14, proposal: 0.5, nego: 0.75 };
const CIRCUMFERENCE = 2 * Math.PI * 2.1;

export const StageIcon = ({ stage, size = 17 }: { stage: Stage; size?: number }) => {
  const color = `var(--s-${stage})`;
  const line = { strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
      {(stage === 'won' || stage === 'lost') && <circle cx="9" cy="9" r="7.5" fill={color} />}
      {stage === 'won' && <path d="m5.9 9.3 2.1 2.1 4.1-4.5" stroke="#fff" {...line} />}
      {stage === 'lost' && <path d="m6.5 6.5 5 5m0-5-5 5" stroke="var(--win)" {...line} />}
      {stage === 'new' && (
        <circle cx="9" cy="9" r="6.6" fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="1.5 1.956" />
      )}
      {PROGRESS[stage] && (
        <>
          <circle cx="9" cy="9" r="6.7" fill="none" stroke={color} strokeWidth="1.5" />
          <circle
            cx="9"
            cy="9"
            r="2.1"
            fill="none"
            stroke={color}
            strokeWidth="4.2"
            strokeDasharray={`${CIRCUMFERENCE * PROGRESS[stage]} 20`}
            transform="rotate(-90 9 9)"
          />
        </>
      )}
    </svg>
  );
};

const SOURCE_TILES: Record<Source, [color: string, glyph: React.ReactNode]> = {
  email: [
    '#1c9be6',
    <>
      <rect x="4.8" y="6" width="10.4" height="8" rx="2" />
      <path d="m5.5 7.6 4.5 3 4.5-3" />
    </>,
  ],
  phone: [
    '#ec1c54',
    <path
      d="M6 6.2c0 4.3 3.5 7.8 7.8 7.8l.4-2.5-2.2-.7-1 1c-1.2-.6-2.2-1.6-2.8-2.8l1-1-.7-2.2L6 6.2Z"
      fill="#fff"
      strokeWidth="1"
    />,
  ],
  web: [
    '#6a5cf0',
    <>
      <circle cx="10" cy="10" r="5" />
      <path d="M5 10h10M10 5c-3 3.2-3 6.8 0 10M10 5c3 3.2 3 6.8 0 10" strokeWidth="1.3" />
    </>,
  ],
  ref: ['#12a06b', <path d="M5.5 12.5v-1A3.5 3.5 0 0 1 9 8h5M11.5 5.3 14.3 8l-2.8 2.7" />],
  li: ['#0a66c2', <path d="M6 9v5M6 6.2h.01M9.3 14V9M9.3 11.2c0-1.3.9-2.2 2.2-2.2s2.2.8 2.2 2.3V14" strokeWidth="1.9" />],
  show: [
    '#f2761d',
    <>
      <path d="M5 7.2h10v2a1 1 0 0 0 0 1.8v2H5v-2a1 1 0 0 0 0-1.8Z" />
      <path d="M11.5 8.7v3" strokeWidth="1.3" />
    </>,
  ],
};

export const SourceIcon = ({ source }: { source: Source }) => {
  const [color, glyph] = SOURCE_TILES[source];
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="1" y="1" width="18" height="18" rx="5.5" fill={color} />
      <g fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {glyph}
      </g>
    </svg>
  );
};

/** Teammates are round, customers are square. The dot marks a task that is due. */
export const Avatar = memo(function Avatar({
  face,
  round,
  dot,
  size,
}: {
  face: Face;
  round?: boolean;
  dot?: boolean;
  size?: number;
}) {
  return (
    <span className={round ? 'av round' : 'av'} style={size ? { width: size, height: size } : undefined}>
      <svg viewBox="0 0 48 48" aria-hidden="true" dangerouslySetInnerHTML={{ __html: portrait(face) }} />
      {dot && <i />}
    </span>
  );
});

export const Logo = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M3.5 2v10M10.5 2v10M3.5 7c2.5 0 2-2.5 3.5-2.5S8 7 10.5 7" />
  </svg>
);

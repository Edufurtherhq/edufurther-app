import type { ReactNode } from 'react';
import { cx } from '@/lib/utils/cx';
import s from './badgeArt.module.css';

/**
 * The ten mentor badges as the designer draws them (Archetypes.dc.html,
 * "Mentor badges", design 1797364363-cf42): each a 180×220 face with its own
 * colour and drawing, copied path by path. Keyed by the server's stamp key
 * (WrapStampRead.key); the face colour and the name's ink are in Stamp.module.css.
 */
export const BADGE_KEYS = [
  'founding_mentor',
  'early_believer',
  'class_of',
  'first_light',
  'mid_year_mover',
  'momentum_maker',
  'week_opener',
  'midweek_mvp',
  'friday_finisher',
  'weekend_hero',
] as const;
export type BadgeKey = (typeof BADGE_KEYS)[number];

const KNOWN: ReadonlySet<string> = new Set(BADGE_KEYS);
/** The board's badge for a server key, or null (a v1 letter, or a key the board doesn't draw). */
export const badgeKey = (key: string | null | undefined): BadgeKey | null =>
  key && KNOWN.has(key) ? (key as BadgeKey) : null;

const n = (v: number) => +v.toFixed(2);
/**
 * The board's four-point sparkle at (x, y), radius r: its curves pull in at
 * 0.12r and 0.28r. Yields the board's own `d` strings (badgeArt.test).
 */
export function sparkle(x: number, y: number, r: number): string {
  const a = n(r * 0.12);
  const b = n(r * 0.28);
  return (
    `M${x},${n(y - r)} C${n(x + a)},${n(y - b)} ${n(x + b)},${n(y - a)} ${n(x + r)},${y} ` +
    `C${n(x + b)},${n(y + a)} ${n(x + a)},${n(y + b)} ${x},${n(y + r)} ` +
    `C${n(x - a)},${n(y + b)} ${n(x - b)},${n(y + a)} ${n(x - r)},${y} ` +
    `C${n(x - b)},${n(y - a)} ${n(x - a)},${n(y - b)} ${x},${n(y - r)} Z`
  );
}

/** The inner frame every badge draws, in its ink. */
const frame = (ink: string | undefined) => (
  <rect x="7" y="7" width="166" height="206" rx="2" fill="none" strokeWidth="1.5" className={ink} />
);

/** Founding Mentor's wall: [x, y, width], the first brick filled. */
const BRICKS: readonly (readonly [number, number, number])[] = [
  [20, 162, 44],
  [72, 162, 40],
  [120, 162, 40],
  [20, 136, 22],
  [50, 136, 40],
  [98, 136, 40],
  [20, 110, 44],
  [72, 110, 40],
  [20, 84, 22],
  [50, 84, 40],
  [20, 58, 44],
];

/** Week Opener's seven dominoes, Sunday first: x, tilt, letter, and whether it has fallen (gold). */
const DOMINOES: readonly (readonly [number, number, string, boolean])[] = [
  [150, 0, 'S', false],
  [128, 0, 'S', false],
  [106, 0, 'F', false],
  [84, 0, 'T', false],
  [62, 5, 'W', false],
  [40, 15, 'T', true],
  [18, 30, 'M', true],
];

/** Midweek Ally's week: [x, y, height], Wednesday full. */
const WEEK: readonly (readonly [number, number, number])[] = [
  [24, 161, 35],
  [44, 147, 49],
  [64, 66, 130],
  [84, 139, 57],
  [104, 156, 40],
  [124, 172, 24],
  [144, 180, 16],
];

/** First Light's sun: its rays, long gold and short white in turn. */
const RAYS = [
  'M80.0,96.0 L114.0,96.0',
  'M80.5,103.7 L95.3,109.8',
  'M74.7,108.7 L98.8,132.8',
  'M69.7,114.5 L75.8,129.3',
  'M62.0,114.0 L62.0,148.0',
  'M54.3,114.5 L48.2,129.3',
  'M49.3,108.7 L25.2,132.8',
  'M43.5,103.7 L28.7,109.8',
  'M44.0,96.0 L10.0,96.0',
  'M43.5,88.3 L28.7,82.2',
  'M49.3,83.3 L25.2,59.2',
  'M54.3,77.5 L48.2,62.7',
  'M62.0,78.0 L62.0,44.0',
  'M69.7,77.5 L75.8,62.7',
  'M74.7,83.3 L98.8,59.2',
  'M80.5,88.3 L95.3,82.2',
];

/** Mid-Year Mover's dial ticks; the two either side of the needle are gold. */
const TICKS = [
  'M28.5,171.9 L14.7,170.1',
  'M32.7,156.3 L19.8,150.9',
  'M40.8,142.3 L29.7,133.7',
  'M52.3,130.8 L43.7,119.7',
  'M66.3,122.7 L60.9,109.8',
  'M81.9,118.5 L79.6,100.7',
  'M98.1,118.5 L100.4,100.7',
  'M113.7,122.7 L119.1,109.8',
  'M127.7,130.8 L136.3,119.7',
  'M139.2,142.3 L150.3,133.7',
  'M147.3,156.3 L160.2,150.9',
  'M151.5,171.9 L165.3,170.1',
];
const GOLD_TICKS = new Set([5, 6]);

export const BADGE_ART: Readonly<Record<BadgeKey, ReactNode>> = {
  founding_mentor: (
    <g>
      {frame(s.sInk)}
      <path d="M14,186 L166,186" strokeWidth="2.5" strokeLinecap="round" className={s.sInk} />
      {BRICKS.map(([x, y, w], i) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={w}
          height="22"
          rx="3"
          strokeWidth="2"
          className={cx(i === 0 ? s.fInk : s.fWhite, s.sInk)}
        />
      ))}
      <path d={sparkle(42, 173, 7)} className={s.fGold} />
      <path d={sparkle(140, 118, 6)} className={s.fInk} />
      <path d={sparkle(112, 64, 5)} className={s.fWhite} />
    </g>
  ),

  early_believer: (
    <g>
      {frame(s.sInk)}
      <path d="M22,190 L158,190" strokeWidth="2.5" strokeLinecap="round" className={s.sInk} />
      <g transform="translate(90 190) scale(1.45) translate(-90 -190)">
        <path d="M58,190 C62,174 118,174 122,190 Z" className={s.fInk} />
        <path
          d="M90,178 C90,158 88,142 92,124"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          className={s.sInk}
        />
        <path d="M91,148 C76,148 64,138 62,124 C78,124 90,132 91,148 Z" className={s.fInk} />
        <path
          d="M92,134 C96,118 110,110 124,112 C122,126 110,136 92,134 Z"
          strokeWidth="2"
          className={cx(s.fWhite, s.sInk)}
        />
        <path d={sparkle(124, 94, 10)} className={s.fGold} />
        <path d={sparkle(58, 104, 5)} className={s.fInk} />
      </g>
    </g>
  ),

  class_of: (
    <g>
      {frame(s.sWhite)}
      <g transform="translate(96 126) scale(1.3) translate(-96 -126)">
        <path d="M50,72 L50,188" strokeWidth="4" strokeLinecap="round" className={s.sWhite} />
        <circle cx="50" cy="70" r="5" className={s.fGold} />
        <path d="M52,80 L148,108 L52,136 Z" className={s.fWhite} />
        <path d="M52,80 L62,83 L62,133 L52,136 Z" className={s.fGold} />
        {/* The pennant's year, as the board draws it for the 2026 edition. */}
        <text x="96" y="118" textAnchor="middle" fontSize="26" className={cx(s.disp, s.fNavyBlue)}>
          ’26
        </text>
        <path d={sparkle(132, 154, 8)} className={s.fGold} />
        <path d={sparkle(110, 172, 5)} className={s.fWhite} />
        <path d={sparkle(146, 178, 4)} className={s.fWhite} />
      </g>
    </g>
  ),

  week_opener: (
    <g>
      {frame(s.sInk)}
      <path d="M12,186 L168,186" strokeWidth="2.5" strokeLinecap="round" className={s.sInk} />
      {DOMINOES.map(([x, tilt, day, fallen]) => {
        const mark = fallen ? s.fInk : s.fWhite;
        return (
          <g key={x} transform={`rotate(${tilt} ${x + 15} 186)`}>
            <rect
              x={x}
              y="90"
              width="15"
              height="96"
              rx="3"
              strokeWidth="2"
              className={cx(fallen ? s.fGold : s.fInk, s.sInk)}
            />
            <path
              d={`M${x + 3},138.0 L${x + 12},138.0`}
              strokeWidth="1.2"
              strokeOpacity="0.6"
              className={fallen ? s.sInk : s.sWhite}
            />
            <circle cx={x + 7.5} cy="114" r="2.3" className={mark} />
            <text x={x + 7.5} y="174" textAnchor="middle" fontSize="9" className={cx(s.mono, mark)}>
              {day}
            </text>
          </g>
        );
      })}
      <path
        d="M28,70 C52,50 92,48 120,64"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1 7"
        className={s.sInk}
      />
      <path
        d="M112,56 L122,65 L109,68"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={s.sInk}
      />
      <path d={sparkle(150, 66, 9)} className={s.fWhite} />
      <path d={sparkle(28, 50, 5)} className={s.fInk} />
    </g>
  ),

  midweek_mvp: (
    <g>
      {frame(s.sInk)}
      <path d="M18,196 L162,196" strokeWidth="2.5" strokeLinecap="round" className={s.sInk} />
      {WEEK.map(([x, y, h]) => (
        <rect
          key={x}
          x={x}
          y={y}
          width="14"
          height={h}
          rx="3"
          fillOpacity={x === 64 ? 1 : 0.3}
          className={s.fInk}
        />
      ))}
      <polygon
        points="71.0,40.0 74.2,48.6 83.4,49.0 76.1,54.7 78.6,63.5 71.0,58.4 63.4,63.5 65.9,54.7 58.6,49.0 67.8,48.6"
        strokeWidth="1.6"
        strokeLinejoin="round"
        className={cx(s.fGold, s.sInk)}
      />
    </g>
  ),

  friday_finisher: (
    <g>
      {frame(s.sWhite)}
      <circle cx="90" cy="128" r="66" fillOpacity="0.08" className={s.fWhite} />
      <path
        d="M60,112 L60,78 A30,30 0 0 1 120,78 L120,90"
        fill="none"
        strokeWidth="11"
        strokeLinecap="round"
        transform="rotate(-14 60 112)"
        className={s.sWhite}
      />
      <rect x="42" y="106" width="96" height="74" rx="12" className={s.fWhite} />
      <rect x="42" y="106" width="96" height="12" rx="6" className={s.fPale} />
      <circle cx="90" cy="138" r="10" className={s.fBlue} />
      <path d="M85,142 L95,142 L98,164 L82,164 Z" className={s.fBlue} />
      <g transform="rotate(-20 98 140)">
        <rect x="96" y="136" width="44" height="8" rx="2" className={s.fGold} />
        <circle cx="150" cy="140" r="13" className={s.fGold} />
        <circle cx="150" cy="140" r="5" className={s.fBlue} />
        <rect x="108" y="144" width="6" height="6" className={s.fGold} />
      </g>
      <path d={sparkle(146, 94, 8)} className={s.fGold} />
      {[50, 70, 90, 110].map((x) => (
        <circle key={x} cx={x} cy="196" r="3.5" fillOpacity="0.55" className={s.fWhite} />
      ))}
      <circle cx="130" cy="196" r="6" className={s.fGold} />
    </g>
  ),

  weekend_hero: (
    <g>
      {frame(s.sWhite)}
      <circle cx="92" cy="148" r="34" fillOpacity="0.18" className={s.fGold} />
      <path d="M128,46 A22,22 0 1 0 150,76 A17,17 0 1 1 128,46 Z" className={s.fGold} />
      <path d={sparkle(44, 60, 6)} className={s.fWhite} />
      <path d={sparkle(78, 44, 4)} className={s.fWhite} />
      <path d={sparkle(104, 78, 3.5)} className={s.fWhite} />
      <path d={sparkle(30, 98, 3)} className={s.fWhite} />
      <path d="M18,196 L162,196" strokeWidth="2.5" strokeLinecap="round" className={s.sWhite} />
      <path d="M22,196 L22,148 L45.0,132 L68,148 L68,196 Z" className={s.fSlate} />
      <path d="M66,196 L66,126 L92.0,110 L118,126 L118,196 Z" className={s.fWhite} />
      <path d="M116,196 L116,152 L139.0,136 L162,152 L162,196 Z" className={s.fSlate} />
      <rect x="32" y="160" width="10" height="12" rx="1.5" className={s.fInk} />
      <rect x="50" y="160" width="10" height="12" rx="1.5" className={s.fInk} />
      <rect x="126" y="166" width="10" height="12" rx="1.5" className={s.fInk} />
      <rect x="144" y="166" width="10" height="12" rx="1.5" className={s.fInk} />
      <rect x="80" y="136" width="24" height="24" rx="2" className={s.fGold} />
      <path d="M92,136 L92,160 M80,148 L104,148" strokeWidth="2" className={s.sWhite} />
      <rect x="86" y="172" width="12" height="24" rx="1.5" className={s.fInk} />
    </g>
  ),

  first_light: (
    <g>
      {frame(s.sWhite)}
      <circle cx="62" cy="96" r="44" fillOpacity="0.12" className={s.fWhite} />
      {RAYS.map((d, i) => (
        <path
          key={d}
          d={d}
          strokeWidth={i % 2 ? 2.5 : 4}
          strokeLinecap="round"
          className={i % 2 ? s.sWhite : s.sGold}
        />
      ))}
      <circle cx="62" cy="96" r="11" className={s.fGold} />
      <circle cx="62" cy="96" r="4.5" className={s.fWhite} />
      <path d={sparkle(126, 70, 6)} className={s.fWhite} />
      <path d={sparkle(146, 104, 4)} className={s.fWhite} />
      <path d={sparkle(116, 130, 3.5)} className={s.fWhite} />
      <path d={sparkle(150, 58, 3)} className={s.fWhite} />
      <path
        d="M20,178 L160,178"
        strokeWidth="2"
        strokeOpacity="0.45"
        strokeLinecap="round"
        className={s.sWhite}
      />
      {/* Twelve months: the first four lit. */}
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={24 + i * 12}
          cy="178"
          r={i < 4 ? 5 : 3}
          fillOpacity={i < 4 ? 1 : 0.5}
          className={i < 4 ? s.fGold : s.fWhite}
        />
      ))}
      <path d="M24,192 L60,192" strokeWidth="3" strokeLinecap="round" className={s.sGold} />
      <path
        d="M62,148 L32,170"
        strokeWidth="1.6"
        strokeDasharray="1 5"
        strokeLinecap="round"
        className={s.sGold}
      />
    </g>
  ),

  mid_year_mover: (
    <g>
      {frame(s.sWhite)}
      <path
        d="M8,180 A82,82 0 0 1 172,180"
        fill="none"
        strokeWidth="2"
        strokeOpacity="0.45"
        className={s.sWhite}
      />
      {TICKS.map((d, i) => (
        <path
          key={d}
          d={d}
          strokeWidth={GOLD_TICKS.has(i) ? 5 : 3}
          strokeLinecap="round"
          className={GOLD_TICKS.has(i) ? s.sGold : s.sWhite}
        />
      ))}
      <path d="M90,180 L90,120" strokeWidth="6" strokeLinecap="round" className={s.sWhite} />
      <path
        d="M64,130 C78,120 102,120 116,130"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1 6"
        className={s.sGold}
      />
      <circle cx="90" cy="180" r="11" strokeWidth="3.5" className={cx(s.fGold, s.sWhite)} />
    </g>
  ),

  momentum_maker: (
    <g>
      {frame(s.sWhite)}
      <path d="M18,192 L162,192" strokeWidth="3" strokeLinecap="round" className={s.sWhite} />
      <rect x="40" y="158" width="28" height="34" rx="5" className={s.fWhite} />
      <rect x="80" y="126" width="28" height="66" rx="5" className={s.fWhite} />
      <rect x="120" y="80" width="28" height="112" rx="5" className={s.fWhite} />
      <path
        d="M24,164 C66,154 104,124 146,70"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        className={s.sGold}
      />
      <path
        d="M126,66 L150,62 L146,86"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={s.sGold}
      />
      <path
        d="M32,204 L62,204 M118,204 L148,204"
        strokeWidth="3"
        strokeLinecap="round"
        className={s.sMint}
      />
    </g>
  ),
};

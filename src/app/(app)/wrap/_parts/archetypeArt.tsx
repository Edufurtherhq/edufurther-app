import type { ReactNode } from 'react';
import { cx } from '@/lib/utils/cx';
import type { StampKey } from './stampStyle';
import s from './ArchetypeStamp.module.css';

/*
 * The six archetype drawings (Archetypes.dc.html, "Mentor archetypes and
 * badges · 2026", design 1797364363-cf42), on the stamp's 200×240 face: the
 * paths are the design's, the colours its classes (white, gold, the darker
 * gold, a pale blue and the face blue). The face and its double border are
 * the stamp's (ArchetypeStamp); each drawing is decorative.
 */

const DASH = { strokeLinecap: 'round' } as const;

/** Pathfinder: a compass, its trail and a gold flag. */
const PATHFINDER = (
  <>
    <circle cx="100" cy="104" r="72" className={s.fW} fillOpacity="0.08" />
    <circle
      cx="100"
      cy="104"
      r="46"
      fill="none"
      className={s.sW}
      strokeWidth="1.2"
      strokeDasharray="2 4"
    />
    <polygon
      points="125.5,129.5 104.9,99.1 100,104 95.1,108.9"
      className={s.fW}
      fillOpacity="0.6"
    />
    <polygon points="74.5,129.5 104.9,108.9 100,104 95.1,99.1" className={s.fW} fillOpacity="0.6" />
    <polygon points="74.5,78.5 95.1,108.9 100,104 104.9,99.1" className={s.fW} fillOpacity="0.6" />
    <polygon points="125.5,78.5 95.1,99.1 100,104 104.9,108.9" className={s.fW} fillOpacity="0.6" />
    <polygon points="100.0,42.0 88.0,104.0 100,104" className={s.fG} />
    <polygon points="100.0,42.0 112.0,104.0 100,104" className={s.fGd} />
    <polygon points="162.0,104.0 100.0,92.0 100,104" className={s.fW} />
    <polygon points="162.0,104.0 100.0,116.0 100,104" className={s.fPb} />
    <polygon points="100.0,166.0 112.0,104.0 100,104" className={s.fW} />
    <polygon points="100.0,166.0 88.0,104.0 100,104" className={s.fPb} />
    <polygon points="38.0,104.0 100.0,116.0 100,104" className={s.fW} />
    <polygon points="38.0,104.0 100.0,92.0 100,104" className={s.fPb} />
    <circle cx="100" cy="104" r="9" className={cx(s.fB, s.sW)} strokeWidth="2.5" />
    <circle cx="100" cy="104" r="3.2" className={s.fG} />
    <text x="100" y="32" textAnchor="middle" className={cx(s.fW, s.north)}>
      N
    </text>
    <path
      d="M26,214 C46,206 50,192 70,192 C92,192 98,206 122,204 C140,202 146,190 152,182"
      fill="none"
      className={s.sW}
      strokeWidth="3"
      strokeDasharray="0.1 8"
      {...DASH}
    />
    <path d="M155,184 L155,152" className={s.sW} strokeWidth="2.5" {...DASH} />
    <path d="M156,153 L176,159 L156,166 Z" className={s.fG} />
    <circle cx="26" cy="214" r="4" className={s.fW} />
  </>
);

/** The lantern's gold rays, as drawn. */
const LANTERN_RAYS = [
  'M162.0,114.0 L176.0,114.0',
  'M153.7,145.0 L165.8,152.0',
  'M153.7,83.0 L165.8,76.0',
  'M38.0,114.0 L24.0,114.0',
  'M46.3,145.0 L34.2,152.0',
  'M46.3,83.0 L34.2,76.0',
  'M131.0,60.3 L138.0,48.2',
  'M69.0,60.3 L62.0,48.2',
];

/** Trusted Guide: a lantern with a gold flame and rays. */
const TRUSTED_GUIDE = (
  <>
    <circle cx="100" cy="116" r="66" className={s.fG} fillOpacity="0.14" />
    <circle cx="100" cy="116" r="42" className={s.fG} fillOpacity="0.2" />
    {LANTERN_RAYS.map((d) => (
      <path key={d} d={d} className={s.sG} strokeWidth="3.5" {...DASH} />
    ))}
    <circle cx="100" cy="36" r="7" fill="none" className={s.sW} strokeWidth="3.5" />
    <path d="M100,43 L100,54" className={s.sW} strokeWidth="3" />
    <polygon points="89,54 111,54 124,72 76,72" className={s.fW} />
    <rect
      x="78"
      y="72"
      width="44"
      height="78"
      rx="5"
      className={cx(s.fW, s.sW)}
      fillOpacity="0.16"
      strokeWidth="5"
    />
    <path
      d="M93,74 L93,148 M107,74 L107,148"
      className={s.sW}
      strokeWidth="1.6"
      strokeOpacity="0.7"
    />
    <path
      d="M100,90 C111,104 115,116 109,127 C105,134 95,134 91,127 C85,116 89,104 100,90 Z"
      className={s.fG}
    />
    <path
      d="M100,108 C105,115 106,121 103,126 C101,129 99,129 97,126 C94,121 95,115 100,108 Z"
      className={s.fW}
    />
    <polygon points="72,150 128,150 121,164 79,164" className={s.fW} />
    <rect x="86" y="164" width="28" height="7" rx="2" className={s.fW} />
    <path d="M58,204 L142,204" className={s.sW} strokeWidth="1.5" strokeDasharray="2 5" {...DASH} />
  </>
);

/** The metronome's scale marks: y, half-width. */
const TICKS = [
  [84, 3.5],
  [97, 4.4],
  [110, 5.3],
  [123, 6.2],
  [136, 7.1],
  [149, 8.0],
  [162, 9.0],
] as const;

/** Steady Hand: a metronome, its swing arc and gold weight. */
const STEADY_HAND = (
  <>
    <circle cx="100" cy="118" r="74" className={s.fW} fillOpacity="0.08" />
    <path
      d="M44,62 A80,80 0 0 1 156,62"
      fill="none"
      className={s.sW}
      strokeWidth="1.6"
      strokeDasharray="2 6"
      {...DASH}
    />
    <circle cx="44" cy="62" r="4" className={s.fG} />
    <circle cx="156" cy="62" r="4" className={s.fG} />
    <path
      d="M90,52 L110,52 Q114,52 115,56 L138,196 L62,196 L85,56 Q86,52 90,52 Z"
      className={s.fW}
    />
    <path d="M94,66 L106,66 L124,178 L76,178 Z" className={s.fB} />
    {TICKS.map(([y, w]) => (
      <path
        key={y}
        d={`M${(100 - w).toFixed(1)},${y} L${(100 + w).toFixed(1)},${y}`}
        className={s.sW}
        strokeOpacity="0.55"
        strokeWidth="1.4"
        {...DASH}
      />
    ))}
    <g transform="rotate(14 100 170)">
      <path d="M100,170 L100,60" className={s.sW} strokeWidth="4" {...DASH} />
      <rect x="90" y="96" width="20" height="16" rx="4" className={s.fG} />
    </g>
    <circle cx="100" cy="170" r="6" className={cx(s.fG, s.sW)} strokeWidth="2.5" />
    <rect x="56" y="196" width="88" height="10" rx="3" className={s.fW} />
  </>
);

/** One key of the All-Rounder's ring: its shaft and teeth (teeth left or right). */
function KeyShaft({ teeth, paint }: { teeth: number; paint: string | undefined }) {
  return (
    <>
      <rect x="96.5" y="118" width="7" height="78" rx="2" className={paint} />
      <rect x={teeth} y="170" width="12" height="7" rx="1.5" className={paint} />
      <rect x={teeth} y="184" width="8" height="7" rx="1.5" className={paint} />
    </>
  );
}

/** All-Rounder: three keys on a ring, the middle one gold. */
const ALL_ROUNDER = (
  <>
    <circle cx="100" cy="122" r="74" className={s.fW} fillOpacity="0.08" />
    <circle cx="100" cy="58" r="18" fill="none" className={s.sW} strokeWidth="5" />
    <g transform="rotate(36 100 76)">
      <path d="M100,76 L100,90" className={s.sW} strokeWidth="4" {...DASH} />
      <circle cx="100" cy="104" r="15" className={s.fW} />
      <circle cx="100" cy="104" r="5" className={s.fB} />
      <KeyShaft teeth={85} paint={s.fW} />
    </g>
    <g transform="rotate(-36 100 76)">
      <path d="M100,76 L100,90" className={s.sW} strokeWidth="4" {...DASH} />
      <rect x="85" y="89" width="30" height="30" rx="7" className={s.fW} />
      <rect x="95" y="99" width="10" height="10" rx="2" className={s.fB} />
      <KeyShaft teeth={103} paint={s.fW} />
    </g>
    <g>
      <path d="M100,76 L100,90" className={s.sW} strokeWidth="4" {...DASH} />
      <polygon
        points="100.0,87.0 105.5,94.5 114.7,95.5 111.0,104.0 114.7,112.5 105.5,113.5 100.0,121.0 94.5,113.5 85.3,112.5 89.0,104.0 85.3,95.5 94.5,94.5"
        className={s.fG}
      />
      <circle cx="100" cy="104" r="4.5" className={s.fB} />
      <KeyShaft teeth={103} paint={s.fG} />
    </g>
    <path d="M40,214 L160,214" className={s.sW} strokeWidth="1.5" strokeDasharray="2 5" {...DASH} />
  </>
);

/** Anchor: the anchor, with a gold dot over it. */
const ANCHOR = (
  <>
    <circle cx="100" cy="122" r="74" className={s.fW} fillOpacity="0.08" />
    <g transform="translate(100 121) scale(1.12) translate(-100 -124.5)" className={s.fW}>
      <circle cx="100" cy="73" r="8.6" fill="none" className={s.sW} strokeWidth="5.6" />
      <rect x="81" y="86" width="38" height="9.5" rx="3" />
      <circle cx="73" cy="90.8" r="4.8" />
      <circle cx="127" cy="90.8" r="4.8" />
      <polygon points="94.2,95 105.8,95 105.8,172 100,181 94.2,172" />
      <path d="M61,139 C62,166 80,182 100,185 C120,182 138,166 139,139 L129.5,141 C128,161 116,173 100,175 C84,173 72,161 70.5,141 Z" />
      <path d="M62,113 L49,147 L65.5,140 L81,145 Z" />
      <path d="M138,113 L151,147 L134.5,140 L119,145 Z" />
      <line x1="100" y1="98" x2="100" y2="171" className={s.sB} strokeWidth="1.3" />
    </g>
    <circle cx="100" cy="47" r="3" className={s.fG} />
  </>
);

/** Wordsmith: a pen nib over a gold squiggle. */
const WORDSMITH = (
  <>
    <circle cx="100" cy="112" r="74" className={s.fW} fillOpacity="0.08" />
    <g transform="rotate(-18 100 120)">
      <path d="M78,44 L122,44 L116,62 L84,62 Z" className={s.fW} />
      <path d="M100,186 L70,116 C68,96 82,76 100,64 C118,76 132,96 130,116 Z" className={s.fW} />
      <path d="M100,186 L100,120" className={s.sB} strokeWidth="3" {...DASH} />
      <circle cx="100" cy="112" r="7" className={s.fB} />
    </g>
    <path
      d="M44,206 C62,194 78,214 96,204 C114,194 128,212 148,202 C156,198 160,196 164,198"
      fill="none"
      className={s.sG}
      strokeWidth="3.5"
      {...DASH}
    />
    <circle cx="100" cy="36" r="3" className={s.fG} />
  </>
);

/** Each archetype's drawing, by its key (stampStyle's stampKey picks it). */
export const ARCHETYPE_ART: Readonly<Record<StampKey, ReactNode>> = {
  pathfinder: PATHFINDER,
  trusted_guide: TRUSTED_GUIDE,
  steady_hand: STEADY_HAND,
  all_rounder: ALL_ROUNDER,
  anchor: ANCHOR,
  wordsmith: WORDSMITH,
};

/** The face's double border, the same on every archetype. */
export const ARCHETYPE_FRAME = (
  <>
    <rect
      x="8"
      y="8"
      width="184"
      height="224"
      rx="3"
      fill="none"
      className={s.sW}
      strokeWidth="1.6"
    />
    <rect
      x="12"
      y="12"
      width="176"
      height="216"
      rx="2"
      fill="none"
      className={s.sW}
      strokeOpacity="0.5"
      strokeWidth="0.7"
    />
  </>
);

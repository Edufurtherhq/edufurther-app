import type { WrapLetter } from '@/lib/api/data/wraps';
import type { StampArchetype } from '../../../_parts/stampStyle';
import { easeBack, easeOut, segment } from '../../../_engine/timeline';

export type ArchetypeView = {
  /** "The" before the italic word, when the name reads "The Anchor". */
  article: string;
  word: string;
  line: string;
  /** The archetype's stamp (_parts/ArchetypeStamp): its key, name and glyph. */
  stamp: StampArchetype;
  year: number;
};

/** null: no archetype this year (v2). The mapper drops the scene then; this is the guard. */
export function selectArchetype(l: WrapLetter): ArchetypeView | null {
  if (!l.content.archetype) return null;
  const { key, name, line, icon } = l.content.archetype;
  const m = /^(The)\s+(.+)$/.exec(name.trim());
  return {
    article: m ? m[1]! : '',
    word: m ? m[2]! : name.trim(),
    line,
    stamp: { key, name, icon },
    year: l.edition.year,
  };
}

/** The design sets a short word ("Anchor") at 64/70, a long one ("Wordsmith") at 50/58 (V2 vs V3). */
export const isLongWord = (word: string) => word.length > 6;

/** The ground turns gold as the badge lands (LetterV2 BG: navy → gold at t ≥ .47). */
export const GOLD_AT = 0.47;

/** A four-point sparkle on a 10×10 box (the design's twinkles). */
export const SPARK =
  'M5,0 C5.4,3.6 6.4,4.6 10,5 C6.4,5.4 5.4,6.4 5,10 C4.6,6.4 3.6,5.4 0,5 C3.6,4.6 4.6,3.6 5,0 Z';

/** The sparkles round the badge: left, top, size (px), twinkle period and delay (s). */
export const SPARKLES: readonly (readonly [number, number, number, number, number])[] = [
  [34, 120, 10, 2.2, 0],
  [318, 140, 8, 1.8, 0.4],
  [70, 260, 6, 2.6, 0.9],
  [340, 300, 12, 2.0, 0.2],
  [22, 410, 8, 2.4, 1.1],
  [300, 430, 6, 1.9, 0.6],
  [120, 96, 6, 2.8, 1.4],
  [250, 100, 9, 2.1, 0.8],
  [352, 520, 7, 2.3, 0.3],
  [40, 560, 10, 2.5, 1.6],
  [180, 640, 6, 2.0, 0.5],
  [300, 610, 8, 2.7, 1.2],
  [96, 340, 5, 1.7, 0.7],
  [270, 250, 5, 2.2, 1.5],
  [200, 180, 4, 1.9, 0.1],
  [150, 470, 5, 2.4, 1.0],
  [366, 200, 6, 2.6, 1.8],
  [14, 300, 6, 2.1, 0.35],
];

/** The scene at `t` (8 s, LetterV2 scene 10): the call, the drumroll, the reveal. */
export function archetypeFrame(t: number) {
  const sg = (a: number, b: number) => segment(t, a, b);
  const b = sg(0.47, 0.6);
  return {
    callOpacity: sg(0.01, 0.05) * (1 - sg(0.19, 0.22)),
    callY: (1 - easeOut(sg(0.01, 0.05))) * 16 - sg(0.19, 0.22) * 16,
    drumOpacity: sg(0.23, 0.26) * (1 - sg(0.43, 0.46)),
    goldOpacity: sg(0.45, 0.52),
    raysOpacity: sg(0.47, 0.58),
    sparklesOpacity: sg(0.48, 0.62),
    badgeOpacity: sg(0.47, 0.53),
    badgeScale: 0.55 + 0.45 * easeBack(b),
    // Lands upright: the stamp carries its archetype's own tilt.
    badgeRotate: 12 * (easeOut(b) - 1),
    nameOpacity: sg(0.62, 0.7),
    nameY: (1 - sg(0.62, 0.7)) * 14,
    lineOpacity: sg(0.7, 0.78),
  };
}

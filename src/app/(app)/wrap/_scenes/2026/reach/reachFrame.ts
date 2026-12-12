import type { WrapLetter } from '@/lib/api/data/wraps';
import { easeOut, segment } from '../../../_engine/timeline';
import { countUp } from '../frame';

/**
 * Reach, "Mentees mentored" (scene 5). Two drawings, picked by the numbers:
 * a year with up to five mentees gets one card each, fanned out (LetterV3);
 * a bigger year gets a grid of people, the ones who came back in gold
 * (LetterV2). The grid holds 21 (three rows of seven); past that each figure
 * stands for more than one mentee and the gold share keeps the proportion.
 */
export type ReachView = {
  mentees: number;
  returning: number;
  layout: 'cards' | 'dots';
};

/** A v1 letter: cards up to five mentees (LetterV3), else the grid. */
export const CARD_LIMIT = 5;
/** The most cards the fan draws: v2's `mentees_view` 'cards' goes up to six. */
export const CARD_MAX = 6;
export const DOT_LIMIT = 21;

/**
 * v2: the server picks the drawing (`rules.mentees_view`). `returningPlays`:
 * the returning scene is registered and in this letter's list, so it says
 * "came back" and reach leaves it out, not saying it twice. When it doesn't
 * play, reach keeps the figure: no other page would show it.
 */
export function selectReach(l: WrapLetter, returningPlays = false): ReachView {
  const { mentees, returning } = l.figures;
  const r = l.rules;
  const cards = r ? r.menteesView === 'cards' : mentees <= CARD_LIMIT;
  return {
    mentees,
    returning: returningPlays ? 0 : returning,
    layout: cards ? 'cards' : 'dots',
  };
}

export type ReachDot = { gold: boolean; opacity: number; scale: number };
export type ReachCard = { shown: boolean; x: number; y: number; rotate: number };

export type ReachFrame = {
  count: number;
  subOpacity: number;
  /** "6 came back for more sessions with you." */
  backOpacity: number;
  captionOpacity: number;
  /** The returning figures have turned gold. */
  glow: boolean;
  dots: ReachDot[];
  cards: ReachCard[];
};

/**
 * Which of `count` figures are gold: `gold` of them, spread from the second
 * figure to the second-last as drawn (LetterV2: 6 of 21 at 1, 4, 8, 11, 15, 19).
 */
export function goldIndices(count: number, gold: number): Set<number> {
  const g = Math.max(0, Math.min(gold, count));
  if (g === count) return new Set(Array.from({ length: count }, (_, i) => i));
  if (g === 1) return new Set([Math.floor(count / 2)]);
  const out = new Set<number>();
  // Room for a figure between each pair: the drawn spread; else evenly.
  const spread = count - 3 >= (g - 1) * 2;
  for (let k = 0; k < g; k++) {
    out.add(
      spread ? Math.floor(1 + (k * (count - 3)) / (g - 1)) : Math.floor(((k + 0.5) * count) / g),
    );
  }
  return out;
}

/** How many figures the grid draws, and how many of them are gold. */
export function dotCounts(mentees: number, returning: number) {
  const count = Math.min(mentees, DOT_LIMIT);
  const back = Math.min(returning, mentees);
  // Scaled past the limit, but anyone who came back shows as at least one
  // gold figure: the pill says they did.
  const scaled = Math.round((back * DOT_LIMIT) / Math.max(1, mentees));
  const gold = mentees <= DOT_LIMIT ? back : back > 0 ? Math.min(count, Math.max(1, scaled)) : 0;
  return { count, gold };
}

/** The cards' colourings, left to right (LetterV3 CB); v2's sixth card is mint. */
export const CARD_TONES = ['deep', 'white', 'navy', 'gold', 'blue', 'mint'] as const;

// The fan as drawn for five cards, by place from left (-1) to right (1).
const FAN_X = [-118, -60, 0, 60, 118];
const FAN_R = [-15, -7.5, 0, 7.5, 15];
const FAN_Y = [26, 8, 0, 8, 26];
/** The fan's value at place `u` (-1..1), between the drawn five (the carousel draws its own five). */
export function fan(table: readonly number[], u: number) {
  const x = (u + 1) * 2;
  const i = Math.min(3, Math.floor(x));
  const f = x - i;
  return (table[i] ?? 0) * (1 - f) + (table[i + 1] ?? 0) * f;
}

export function reachFrame(t: number, view: ReachView): ReachFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  if (view.layout === 'cards') {
    const n = Math.min(view.mentees, CARD_MAX);
    const spread = easeOut(sg(0.66, 0.78));
    const f = 0.35 + 0.65 * spread;
    return {
      count: countUp(view.mentees, sg(0.02, 0.24)),
      subOpacity: sg(0.22, 0.3),
      backOpacity: 0,
      captionOpacity: 0,
      glow: false,
      dots: [],
      cards: Array.from({ length: n }, (_, i) => {
        const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
        const p = sg(0.32 + i * 0.06, 0.48 + i * 0.06);
        const q = easeOut(p);
        const bob = Math.sin(Math.PI * sg(0.8 + i * 0.03, 0.88 + i * 0.03)) * -10;
        return {
          shown: p > 0,
          x: fan(FAN_X, u) * f,
          y: (1 - q) * 340 + fan(FAN_Y, u) * f + bob,
          rotate: fan(FAN_R, u) * f * q + (1 - q) * (i % 2 ? 8 : -8),
        };
      }),
    };
  }
  const { count, gold } = dotCounts(view.mentees, view.returning);
  const golden = goldIndices(count, gold);
  const gl = sg(0.72, 0.78);
  const glow = gl > 0.5;
  return {
    count: countUp(view.mentees, sg(0.02, 0.3)),
    subOpacity: sg(0.26, 0.34),
    backOpacity: sg(0.36, 0.44),
    captionOpacity: sg(0.84, 0.92),
    glow,
    dots: Array.from({ length: count }, (_, i) => {
      const p = sg(0.45 + i * 0.011, 0.52 + i * 0.011);
      const g = golden.has(i) && glow;
      return {
        gold: g,
        opacity: p > 0 ? (g ? 1 : p * (glow ? 0.55 : 1)) : 0,
        scale: 0.5 + 0.5 * easeOut(p) + (g ? 0.16 * Math.sin(Math.PI * gl) : 0),
      };
    }),
    cards: [],
  };
}

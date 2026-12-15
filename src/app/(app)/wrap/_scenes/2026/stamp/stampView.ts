import { ICON_NAMES, type IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import type { WrapSceneKey } from '@/lib/api/data/wrapsWire';

/** A stamp as a scene shows it: its words from the content file, and "Stamp n of N". */
export type StampView = {
  slot: number;
  /** v2: the server's stamp key, which picks the designer's badge (badgeArt); null on a v1 letter. */
  key: string | null;
  /** Its place among the stamps the letter reveals one by one (1-based; 0: not revealed by a scene). */
  n: number;
  /** How many the letter reveals one by one. */
  of: number;
  name: string;
  sub: string;
  caption1: string;
  caption2: string | null;
  /** v2: the badge's glyph; null (v1, or a name the icon font lacks) draws the scene's own art. */
  icon: IconName | null;
};

const KNOWN: ReadonlySet<string> = new Set(ICON_NAMES);
/** A server-named glyph, or null: an unknown name falls back to the generic art, never its ligature text. */
export const stampGlyph = (name: string | null): IconName | null =>
  name && KNOWN.has(name) ? (name as IconName) : null;

/** The scenes that reveal each slot's stamp, one by one. */
const REVEALED_IN: Readonly<Record<number, readonly WrapSceneKey[]>> = {
  1: ['member_since'],
  2: ['consistency', 'momentum'],
  3: ['rhythm'],
};

/**
 * The slots the letter's scenes reveal, in order. A stamp can be earned with
 * no scene of its own (backend: a tie between days that earn the same stamp
 * keeps the day stamp and drops rhythm): it lands on the stamps envelope only,
 * so "Stamp n of N" counts the others and never promises one that never comes.
 */
function revealedSlots(l: WrapLetter): number[] {
  return l.content.stamps
    .map((s) => s.slot)
    .filter((slot) => (REVEALED_IN[slot] ?? []).some((k) => l.scenes.includes(k)))
    .sort((a, b) => a - b);
}

/** The letter's stamp in `slot`, or null when the content file has none there. */
export function selectStamp(l: WrapLetter, slot: number): StampView | null {
  const s = l.content.stamps.find((x) => x.slot === slot);
  if (!s) return null;
  const revealed = revealedSlots(l);
  return {
    slot,
    key: s.key,
    n: revealed.indexOf(slot) + 1,
    of: revealed.length,
    name: s.name,
    sub: s.sub,
    caption1: s.caption1,
    caption2: s.caption2,
    icon: stampGlyph(s.icon),
  };
}

/** "Midweek Ally" → ["Midweek ", "Ally"]: the design sets the last word in italic. */
export function splitLastWord(name: string): [string, string] {
  const at = name.trimEnd().lastIndexOf(' ');
  return at < 0 ? ['', name] : [name.slice(0, at + 1), name.slice(at + 1)];
}

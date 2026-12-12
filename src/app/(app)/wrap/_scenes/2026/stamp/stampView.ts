import { ICON_NAMES, type IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';

/** A stamp as a scene shows it: its words from the content file, and "Stamp n of N". */
export type StampView = {
  slot: number;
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

/** The letter's stamp in `slot`, or null when the content file has none there. */
export function selectStamp(l: WrapLetter, slot: number): StampView | null {
  const s = l.content.stamps.find((x) => x.slot === slot);
  if (!s) return null;
  return {
    slot,
    of: l.content.stamps.length,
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

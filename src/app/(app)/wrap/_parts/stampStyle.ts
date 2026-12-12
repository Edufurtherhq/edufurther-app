import { ICON_NAMES, type IconName } from '@/components/atoms/Icon/iconNames';
import { WRAP_COPY as C } from '@/lib/copy/wrap';

/** The archetype as the stamp needs it: the letter's `content.archetype`, or the banner's icon alone. */
export type StampArchetype = { key: string | null; icon: string; name?: string };

/** The six archetype keys (backend wrap_badges.py); each has its face, ink and tilt in the CSS. */
export const STAMP_KEYS = [
  'anchor',
  'trusted_guide',
  'steady_hand',
  'all_rounder',
  'wordsmith',
  'pathfinder',
] as const;
export type StampKey = (typeof STAMP_KEYS)[number];

const KEYS: ReadonlySet<string> = new Set(STAMP_KEYS);
/**
 * With no key it knows (a server before backend #794 sends the banner's icon
 * alone; a v1 letter has none; a newer backend may add an archetype), the
 * colours are found by the glyph each archetype is sent with. A glyph not here
 * falls back to the Anchor, never a crash.
 */
const BY_ICON: Readonly<Record<string, StampKey>> = {
  anchor: 'anchor',
  handshake: 'trusted_guide',
  event_repeat: 'steady_hand',
  hub: 'all_rounder',
  edit_note: 'wordsmith',
  explore: 'pathfinder',
};

/** Which stamp colours to draw: by key, else (no key, or one unknown) by icon, else the Anchor's. */
export function stampKey(a: StampArchetype): StampKey {
  if (a.key && KEYS.has(a.key)) return a.key as StampKey;
  return BY_ICON[a.icon] ?? 'anchor';
}

const GLYPHS: ReadonlySet<string> = new Set(ICON_NAMES);
/** The server names a glyph; one outside the app's icon font would draw as its name. */
export const stampGlyph = (icon: string, fallback: IconName): IconName =>
  GLYPHS.has(icon) ? (icon as IconName) : fallback;

/** The stamp's italic word: the design's short word by key, else the name without "The". */
export function stampWord(a: StampArchetype): string {
  const known = a.key ? C.stampWord[a.key] : undefined;
  return known ?? (a.name ?? '').trim().replace(/^The\s+/, '');
}

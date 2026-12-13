import { ICON_NAMES, type IconName } from '@/components/atoms/Icon/iconNames';
import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { easeOut } from '../../../_engine/timeline';
import { beats } from '../motion';

/** The shipped scene's length (PlatformWrap.dc.html s9: 7.0 s). */
export const SHIPPED_SECONDS = 7.0;

/** The design's list holds ten rows. */
export const SHIPPED_ROWS = 10;

/**
 * A glyph the team named that the app's icon font doesn't hold would draw as
 * its ligature text ("rocket"): it gets a plain tick instead.
 */
const FALLBACK_ICON: IconName = 'check_circle';
const KNOWN = new Set<string>(ICON_NAMES);
export const shippedIcon = (name: string): IconName =>
  KNOWN.has(name) ? (name as IconName) : FALLBACK_ICON;

/** The team's list of what shipped this year, and its kicker ("Aug – Nov 2026"). */
export type ShippedView = {
  period: string | null;
  items: { icon: IconName; name: string }[];
};

export const selectShipped = (w: PlatformWrap): ShippedView => ({
  period: w.content.shippedPeriod?.trim() || null,
  items: w.content.shipped
    .map((s) => ({ icon: shippedIcon(s.icon), name: s.name.trim() }))
    .filter((s) => s.name)
    .slice(0, SHIPPED_ROWS),
});

/** No list from the team, no scene. */
export const hasShipped = (w: PlatformWrap) => selectShipped(w).items.length > 0;

/**
 * The scene at `t` (0..1 of 7 s): the line rises in, then the rows slide in
 * from the right one by one. Reduced motion: the last frame.
 */
export function shippedFrame(t: number, rows: number) {
  const { at, up } = beats(t, SHIPPED_SECONDS);
  return {
    headOpacity: at(0.2, 0.7),
    headY: up(0.2, 0.7),
    rows: Array.from({ length: rows }, (_, i) => {
      const p = easeOut(at(1.0 + i * 0.24, 1.4 + i * 0.24));
      return { opacity: p, x: (1 - p) * 80 };
    }),
  };
}

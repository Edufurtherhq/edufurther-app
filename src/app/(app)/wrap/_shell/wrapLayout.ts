import { appEnv } from '@/lib/config/preview';

/*
 * TEMPORARY (owner, Dec 2026): the team is comparing the letter's two layouts
 * on desktop. Once they pick one, the losing branch, this switch, the
 * ?wrapLayout= override and the Layout toggle are deleted in one PR.
 */

/** How the letter lays out: the centred phone card, or the full-window page. */
export type WrapLayout = 'card' | 'wide';
/** The team's setting: `auto` (wide on a wide window, else the card) or always the card. */
export type WrapLayoutSetting = 'auto' | 'card';
/** What ?wrapLayout= may ask for, outside production. */
export type WrapLayoutOverride = WrapLayoutSetting | 'wide';

/** The one place the layout is chosen. Production always runs this. */
export const WRAP_LAYOUT: WrapLayoutSetting = 'auto';

export const LAYOUT_PARAM = 'wrapLayout';

/**
 * Wide from here: a laptop or a landscape tablet (1024+) that is wider than
 * tall. Below it, or in portrait, today's card. The card's own stage is
 * 560×820, so at 1024 a two-column page has room the card leaves empty.
 */
export const WIDE_MIN_W = 1024;

const OVERRIDES: readonly WrapLayoutOverride[] = ['auto', 'card', 'wide'];

export function parseLayoutParam(raw: string | null | undefined): WrapLayoutOverride | null {
  return OVERRIDES.find((o) => o === raw) ?? null;
}

/** A production build on the production deployment. Local dev and staging are not. */
export function isProductionBuild(
  nodeEnv: string | undefined = process.env.NODE_ENV,
  env: string | undefined = process.env.NEXT_PUBLIC_APP_ENV,
): boolean {
  return nodeEnv === 'production' && appEnv(env) === 'production';
}

/** The override works outside production, and for an admin in Preview as user. */
export function canOverrideLayout(production: boolean, previewing: boolean): boolean {
  return !production || previewing;
}

/** A window the wide page is for: 1024+ and wider than tall. */
export function isWideWindow(viewW: number, viewH: number): boolean {
  return viewW >= WIDE_MIN_W && viewW > viewH;
}

/**
 * The Layout toggle shows where the override works and only on a wide
 * window: below it Card and Wide look alike, and the toggle covers the card.
 */
export function showLayoutToggle(canOverride: boolean, viewW: number, viewH: number): boolean {
  return canOverride && isWideWindow(viewW, viewH);
}

export function decideLayout(
  setting: WrapLayoutOverride,
  viewW: number,
  viewH: number,
): WrapLayout {
  if (setting !== 'auto') return setting;
  return isWideWindow(viewW, viewH) ? 'wide' : 'card';
}

/** The setting in force: the URL's, where it may override, else the team's. */
export function layoutSetting(param: string | null, canOverride: boolean): WrapLayoutOverride {
  return (canOverride && parseLayoutParam(param)) || WRAP_LAYOUT;
}

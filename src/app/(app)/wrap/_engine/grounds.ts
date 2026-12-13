import type { Ground } from './types';

/**
 * How each ground reads (LetterV2 DARK / BRIGHT): `dark` takes white ink and a
 * white logo; `bright` (gold, mint) takes navy ink and a black logo; `light`
 * takes navy ink and the logo as drawn. The colours themselves live in
 * LetterShell.module.css, keyed by [data-ground], from wrap tokens.
 */
export type Tone = 'dark' | 'bright' | 'light';

export const GROUND_TONE: Record<Ground, Tone> = {
  blue: 'dark',
  blueDeep: 'dark',
  violet: 'dark',
  green: 'dark',
  navy: 'dark',
  mint: 'bright',
  mintBright: 'bright',
  gold: 'bright',
  blueTint: 'light',
  mintTint: 'light',
  paper: 'light',
  page: 'light',
};

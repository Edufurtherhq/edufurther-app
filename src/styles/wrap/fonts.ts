import localFont from 'next/font/local';

/**
 * The year-end wrap's three typefaces (product, 2026-12-11: ADR 0015, the one
 * exception to ADR 0002). Import this module ONLY from wrap code (the letter
 * dialog, banner, carousel, platform wrap), and only from code that is itself
 * code-split: the @font-face rules then ship in that chunk's CSS, and nothing
 * fetches a file until wrap text renders. Never import it from app/layout.tsx
 * or app/fonts.ts.
 *
 * Files: Latin subsets cut by `python scripts/fonts/build_fonts.py <dir> wrap`
 * from google/fonts (SIL OFL, licences alongside in app/fonts/).
 *
 * preload: false on all three: next/font would otherwise ask the page that
 * imports this to preload ~180 KB the visitor may never open. display: swap,
 * with next/font's metric-matched fallback, so text shows at once and barely
 * moves when the face arrives.
 */
export const bricolage = localFont({
  src: '../../app/fonts/bricolage-grotesque-var.woff2',
  weight: '400 800',
  variable: '--ff-wrap-display',
  display: 'swap',
  preload: false,
});

export const instrumentSerif = localFont({
  src: [
    { path: '../../app/fonts/instrument-serif-italic.woff2', weight: '400', style: 'italic' },
    // Upright, so upright text in this role never borrows the italic.
    { path: '../../app/fonts/instrument-serif-regular.woff2', weight: '400', style: 'normal' },
  ],
  variable: '--ff-wrap-serif',
  display: 'swap',
  preload: false,
  adjustFontFallback: 'Times New Roman',
});

export const dmMono = localFont({
  src: [
    { path: '../../app/fonts/dm-mono-400.woff2', weight: '400', style: 'normal' },
    { path: '../../app/fonts/dm-mono-500.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--ff-wrap-mono',
  display: 'swap',
  preload: false,
});

/** The three --ff-wrap-* variables, for the wrap's root element only. */
export const wrapFontVariables = [
  bricolage.variable,
  instrumentSerif.variable,
  dmMono.variable,
].join(' ');

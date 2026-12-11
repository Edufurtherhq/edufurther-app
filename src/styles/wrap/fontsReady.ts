'use client';

import { useEffect, useState } from 'react';
import { bricolage, dmMono, instrumentSerif } from './fonts';

/** Past this, the letter opens in the fallback faces rather than wait longer. */
const FONTS_WAIT_MS = 2500;

/** The faces the letter's first page draws with (LetterV2 envelope). */
const FIRST_FACES = () => [
  `800 1em ${bricolage.style.fontFamily}`,
  `italic 400 1em ${instrumentSerif.style.fontFamily}`,
  `400 1em ${dmMono.style.fontFamily}`,
  `500 1em ${dmMono.style.fontFamily}`,
];

const canLoad = () => typeof document !== 'undefined' && !!document.fonts?.load;

/**
 * True once the wrap's faces are in, or after 2.5 s, whichever is first. The
 * letter is a drawn piece in large display type: shown before its faces
 * arrive, its headline visibly swaps face in front of the reader. Its loading
 * state holds until this is true. The fonts stay
 * display: swap and unpreloaded (ADR 0015); this only fetches them as the
 * letter opens, alongside its data.
 */
export function useWrapFontsReady(): boolean {
  const [ready, setReady] = useState(() => !canLoad());
  useEffect(() => {
    if (!canLoad()) return;
    let live = true;
    const done = () => {
      if (live) setReady(true);
    };
    const timer = window.setTimeout(done, FONTS_WAIT_MS);
    Promise.all(FIRST_FACES().map((f) => document.fonts.load(f))).then(done, done);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}

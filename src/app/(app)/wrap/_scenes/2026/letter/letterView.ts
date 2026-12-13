import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { formatLetterDate } from '@/lib/utils/format';
import { easeOut, segment } from '../../../_engine/timeline';
import { letterParagraphs } from './letterLayout';

/**
 * The final letter page (LetterV2/V3.dc.html scene 11), as the screen and the
 * downloaded PNG both draw it: one model, so the two never differ.
 */
export type LetterView = {
  year: number;
  /** "1 Dec 2026". */
  dated: string;
  /** The server's paragraphs, then the design's closing ones it doesn't say (letterLayout); plain text. */
  paragraphs: string[];
  /** "With thanks from 21 mentees". */
  thanks: string;
  /** The server's P.S. without its "P.S." (drawn bold on its own), or null. */
  ps: string | null;
  sealed: boolean;
  /** The seal switch: off, the seal is drawn but can't be pressed. */
  canSeal: boolean;
};

/** "P.S. Goodness has set out…" → "Goodness has set out…". */
export const psBody = (ps: string | null) => {
  const body = ps?.replace(/^\s*P\.\s?S\.?\s*/i, '').trim();
  return body ? body : null;
};

export function letterView(l: WrapLetter): LetterView {
  return {
    year: l.edition.year,
    dated: formatLetterDate(l.edition.letterDate, 'short'),
    paragraphs: letterParagraphs(l),
    thanks: C.thanksFrom(l.figures.mentees),
    ps: psBody(l.state.ps),
    sealed: l.state.sealedAt !== null,
    canSeal: l.edition.flags.seal,
  };
}

/** The page at a moment of its 1.7 s arrival (LetterV2 fnOp / fnY / hintOp). */
export function letterFrame(t: number, sealed: boolean) {
  const arrive = easeOut(segment(t, 0, 0.5));
  return {
    cardOpacity: arrive,
    cardY: (1 - arrive) * 20,
    hintOpacity: sealed ? 0 : easeOut(segment(t, 0.4, 0.8)),
  };
}

/** How long the seal is held to seal (LetterV2: +0.035 every 30 ms). */
export const HOLD_MS = 860;

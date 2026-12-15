import type { CSSProperties } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { CARD_TONES } from './reachFrame';
import tones from './cardTones.module.css';

/** The caller's sizes for each piece: the scene draws the card at 140×200, the carousel at 112×160. */
export type MenteeCardClasses = { card: string; person: string; future: string; number: string };

/**
 * One mentee's card in the fan (LetterV3 / CarouselV3): a figure, "Mentee" and
 * its number, coloured by its place. Placed and moved by the caller (`style`).
 * Decorative pieces only: the fan around it carries the label.
 */
export function MenteeCard({
  index,
  classes,
  style,
}: {
  /** 0-based place from the left. */
  index: number;
  classes: MenteeCardClasses;
  style?: CSSProperties;
}) {
  return (
    <div className={cx(classes.card, tones.tone)} data-tone={CARD_TONES[index]} style={style}>
      <svg viewBox="0 0 72 70" aria-hidden className={classes.person}>
        <circle cx="36" cy="20" r="17" opacity="0.85" />
        <path d="M4,70 C4,48 18,40 36,40 C54,40 68,48 68,70 Z" />
      </svg>
      <div className={cx(wrap.mono, classes.future)}>{C.cardLabel}</div>
      <div className={cx(wrap.disp, classes.number)}>{String(index + 1).padStart(2, '0')}</div>
    </div>
  );
}

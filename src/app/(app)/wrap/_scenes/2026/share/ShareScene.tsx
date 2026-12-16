'use client';

import { useEffect, useRef, useState } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatTenths } from '@/lib/utils/format';
import { EVENT_CUES } from '@/lib/wrap/sound';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { ScratchCard } from './ScratchCard';
import { oneIn, shareFrame, underZoom, type ShareView } from './shareFrame';
import { useEarlierAnswer } from '../shared/useEarlierAnswer';
import styles from './ShareScene.module.css';

/** The reveal's length once the card comes off (LetterV2 anim(3400)). */
export const REVEAL_MS = 3400;

/**
 * Scene 7, your share (LetterV2.dc.html). It asks first: a scratch card hides
 * the mentor's share of the platform's mentoring time. Scratching it away (it
 * comes off once they lift their finger), or "tap to reveal", shows the number
 * and the pie; the reading time runs once they have drawn, then the letter moves on.
 */
export function ShareScene({ t, reduced, view, ctl }: SceneProps<ShareView>) {
  // Back on the card after revealing it in this playback: the reveal, as left.
  const earlier = useEarlierAnswer(ctl, 'share', () => {
    ctl.cueState({ done: true });
    ctl.setMode('dwell', REVEAL_MS);
  });
  const [revealed, setRevealed] = useState(earlier !== null);
  const [cleared, setCleared] = useState(0);
  const answerRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLDivElement>(null);
  const pct = view.sharePct;

  // The card goes when revealed: the answer takes the focus, and is read out.
  useEffect(() => {
    if (revealed) answerRef.current?.focus();
  }, [revealed]);

  // No share (the backend leaves the scene out then): nothing to ask, move on.
  useEffect(() => {
    if (pct === null) ctl.setMode('dwell');
  }, [pct, ctl]);
  if (pct === null) return null;

  const reveal = () => {
    if (revealed) return;
    ctl.firstTap();
    ctl.cue(EVENT_CUES.reveal);
    ctl.cueState({ done: true });
    setRevealed(true);
    ctl.setMode('dwell', REVEAL_MS);
    // Kept for going back, not sent: a reveal is not a quiz answer.
    ctl.answer(1, { send: false });
  };
  const n = oneIn(pct);

  if (!revealed) {
    return (
      <div className={styles.ask}>
        <div className={cx(wrap.mono, styles.kicker)}>{C.shareKicker}</div>
        <h2 className={cx(wrap.head, styles.question)}>
          {C.shareAskLead}
          <span className={cx(wrap.ital, styles.you)}>{C.shareAskYou}</span>
          {C.shareAskTail}
        </h2>
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <span className={wrap.mono}>{C.shareCard(view.year)}</span>
            <span className={cx(wrap.mono, wrap.hint, styles.hint)}>{C.scratchHint}</span>
          </div>
          <div className={styles.area}>
            {/* Under the cover: read out only once revealed (the next screen). */}
            <div
              className={styles.under}
              style={{ transform: `scale(${underZoom(cleared).toFixed(3)})` }}
              aria-hidden
            >
              <div ref={numberRef} className={cx(wrap.disp, styles.oneIn)}>
                {C.oneIn(n)}
              </div>
              <div className={styles.oneInSub}>{C.oneInSub}</div>
            </div>
            <ScratchCard
              year={view.year}
              onCleared={setCleared}
              onReveal={reveal}
              target={numberRef}
            />
          </div>
        </div>
        <p className={styles.or}>
          {C.scratchOr}
          <button type="button" className={cx(styles.reveal, wrap.focus)} onClick={reveal}>
            {C.reveal}
          </button>
        </p>
      </div>
    );
  }

  const f = shareFrame(t, pct);
  const shown = reduced ? pct : f.shown;
  return (
    <div
      ref={answerRef}
      tabIndex={-1}
      className={styles.answer}
      style={{ transform: `scale(${(reduced ? 1 : f.zoom).toFixed(3)})` }}
    >
      <div className={cx(wrap.mono, styles.kicker)}>{C.shareKicker}</div>
      {/* The figure counts up; a screen reader hears the final one. */}
      <div className={cx(wrap.disp, styles.pct)}>
        <span className="sr-only">{`${formatTenths(pct)}%`}</span>
        <span aria-hidden>
          {formatTenths(shown)}
          <span className={styles.pctSign}>%</span>
        </span>
      </div>
      <div className={cx(wrap.head, styles.ofAll)}>{C.shareOfAll}</div>
      <svg
        role="img"
        aria-label={C.sharePie(formatTenths(pct))}
        width="300"
        height="250"
        viewBox="0 0 300 250"
        className={styles.pie}
      >
        <circle cx="150" cy="125" r="112" className={styles.pieRing} />
        <path d={f.pie.rest} className={styles.pieRest} opacity={f.pieOpacity} />
        <path d={f.pie.wedge} className={styles.pieWedge} opacity={f.pieOpacity} />
        <text
          x={f.pie.youX}
          y={f.pie.youY}
          textAnchor="middle"
          className={styles.pieYou}
          opacity={f.youOpacity}
        >
          {C.pieYou}
        </text>
      </svg>
      <p className={styles.means} style={{ opacity: f.copyOpacity }}>
        {C.shareMeansLead}
        <mark className={styles.mark}>{C.shareMeans(n)}</mark>
        {C.shareMeansTail}
      </p>
    </div>
  );
}

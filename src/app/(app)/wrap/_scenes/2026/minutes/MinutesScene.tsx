'use client';

import { useEffect, useId, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import { countUp } from '../frame';
import {
  ANSWER_MS,
  MINUTES_KEY,
  BLOCK_LIMIT,
  CARD_LIMIT,
  isClose,
  minutesFrame,
  sliderTicks,
  ticketUnit,
  unitCell,
  type MinutesView,
} from './minutesFrame';
import styles from './MinutesScene.module.css';

/**
 * Scene 4, mentoring minutes (LetterV2/V3.dc.html, as drawn). It asks for a
 * guess on a slider; "Let's see" records it and restarts the timeline on the
 * answer: the real minutes count in, are underlined, and are said again as
 * the same time in the edition's unit. Reduced motion: the question and the
 * answer written in full, nothing counting.
 */
export function MinutesScene({ t, reduced, view, ctl }: SceneProps<MinutesView>) {
  const { quiz, comparison: cmp } = view;
  const total = C.unitMin(formatCount(view.minutes));
  // Back on a scene already answered in this playback: its answer, as left.
  const [earlier] = useState(() => {
    const a = ctl.answered(MINUTES_KEY);
    return typeof a === 'number' ? a : null;
  });
  const [guess, setGuess] = useState(
    () => earlier ?? Math.min(quiz.max, Math.max(quiz.min, quiz.start)),
  );
  const [answered, setAnswered] = useState(earlier !== null);
  useEffect(() => {
    if (earlier === null) return;
    ctl.cueState({ done: true });
    ctl.setMode('timeline', ANSWER_MS);
    // Once, on entering: the scene's earlier answer doesn't change after.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const inputId = useId();
  const f = minutesFrame(reduced ? 1 : t, answered);

  const lock = () => {
    if (answered) return;
    ctl.cue('softTap');
    ctl.cueState({ done: true });
    setAnswered(true);
    ctl.setMode('timeline', ANSWER_MS);
    ctl.answer(guess);
  };

  if (!answered) {
    return (
      <div className={styles.ask}>
        <div className={cx(wrap.mono, styles.kicker)}>{C.minutesKicker}</div>
        {/* Typed in for the eye; said once, whole, for a screen reader. */}
        <h2 className="sr-only">{C.minutesAsk}</h2>
        <div className={cx(wrap.head, styles.question)} aria-hidden>
          {typed(C.minutesAsk, f.question)}
          {f.askCaret && !reduced && <span className={wrap.caret} />}
        </div>
        <div className={styles.controls} style={{ opacity: f.controls }}>
          <label htmlFor={inputId} className={cx(wrap.ital, styles.iGave)}>
            {C.iGave}
          </label>
          {/* The slider says its own value; this is the same number, drawn large. */}
          <div className={styles.guessRow} aria-hidden>
            <span className={cx(wrap.disp, styles.guess)}>{formatCount(guess)}</span>
            <span className={cx(wrap.ital, styles.unit)}>{C.minutesWord}</span>
          </div>
          <input
            id={inputId}
            type="range"
            className={cx(styles.range, wrap.focus)}
            min={quiz.min}
            max={quiz.max}
            step={quiz.step}
            value={guess}
            aria-valuetext={C.minutesValue(formatCount(guess))}
            onChange={(e) => setGuess(Number(e.target.value))}
          />
          <div className={cx(wrap.mono, styles.ticks)} aria-hidden>
            {sliderTicks(quiz.min, quiz.max).map((n) => (
              <span key={n}>{formatCount(n)}</span>
            ))}
          </div>
          <button type="button" className={cx(wrap.btn, wrap.btnMint, styles.see)} onClick={lock}>
            {C.letsSee}
          </button>
        </div>
      </div>
    );
  }

  const g = formatCount(guess);
  const said = isClose(guess, view.minutes, quiz.tolerance) ? C.guessedClose(g) : C.guessedOff(g);
  const cards = cmp.count <= CARD_LIMIT;
  const cells = Math.min(cmp.count, cards ? CARD_LIMIT : BLOCK_LIMIT);
  const hide = 1 - f.underline;

  return (
    <div className={styles.answer}>
      <div className={cx(wrap.mono, styles.kicker)}>{C.minutesKicker}</div>
      <p className={cx(wrap.ital, styles.said)} style={{ opacity: f.guessLine }}>
        {said}
      </p>
      <p className={cx(wrap.disp, styles.minutes)}>{formatCount(countUp(view.minutes, f.count))}</p>
      {/* Drawn left to right: the clip slides one way, the line the other. */}
      <div
        className={styles.reveal}
        style={{ transform: `translateX(${(-hide * 100).toFixed(2)}%)` }}
        aria-hidden
      >
        <svg
          width="300"
          height="16"
          viewBox="0 0 300 16"
          className={styles.underline}
          style={{ transform: `translateX(${(hide * 100).toFixed(2)}%)` }}
        >
          <path d="M3,10 C70,2 150,14 297,5" />
        </svg>
      </div>
      <p className={styles.spent} style={{ opacity: f.sub }}>
        {C.minutesSpent}
      </p>

      <div
        className={styles.ticket}
        style={{ opacity: f.ticket, transform: `translateY(${f.ticketY.toFixed(1)}px) rotate(-1.5deg)` }}
      >
        <div className={styles.ticketHead}>
          <span className={wrap.mono}>{C.sameTimeIn(ticketUnit(C.sameTimeIn, cmp.unitLabel, total))}</span>
          <span className={cx(wrap.mono, styles.total)}>{total}</span>
        </div>
        <div className={styles.unitRow}>
          <span className={styles.unitIcon}>
            <Icon name="school" size={30} />
          </span>
          <span className={cx(wrap.disp, styles.unitCount)}>
            {formatCount(Math.round(cmp.count * f.units))}
          </span>
          <span className={styles.unitName}>
            {cmp.unitLabel}
            <br />
            <span className={cx(wrap.mono, styles.unitEach)}>
              {C.eachUnit(formatCount(cmp.unitMinutes))}
            </span>
          </span>
        </div>
        <div className={cards ? styles.cards : styles.blocks} aria-hidden>
          {Array.from({ length: cells }, (_, i) => {
            const c = unitCell(f.units, i, cells);
            return (
              <div
                key={i}
                className={cards ? styles.card : styles.block}
                data-filled={c.filled || undefined}
                data-alt={i % 2 === 1 || undefined}
                style={{ transform: `scale(${c.scale.toFixed(3)})` }}
              >
                {cards && (
                  <>
                    <span className={cx(wrap.disp, styles.cardN)}>{i + 1}</span>
                    <span className={cx(wrap.mono, styles.cardMin)}>
                      {C.unitMin(formatCount(cmp.unitMinutes))}
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <p className={styles.closing} style={{ opacity: f.caption }}>
          {cmp.closing}
        </p>
      </div>
    </div>
  );
}

'use client';

import { useId, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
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
import { useEarlierAnswer } from '../shared/useEarlierAnswer';
import { useRevealOnly } from '../shared/useRevealOnly';
import styles from './MinutesScene.module.css';

/**
 * Scene 4, mentoring minutes (LetterV2/V3.dc.html, as drawn). It asks for a
 * guess on a slider; "Let's see" records it and restarts the timeline on the
 * answer: the real minutes count in, are underlined, and are said again as
 * the same time in the edition's unit. Reduced motion: the question and the
 * answer written in full, nothing counting.
 */
export function MinutesScene({ t, reduced, view, ctl }: SceneProps<MinutesView>) {
  const { quiz } = view;
  const total = C.unitMin(formatCount(view.minutes));
  // Back on a scene already answered in this playback: its answer, as left.
  const earlier = useEarlierAnswer(ctl, MINUTES_KEY, () => {
    ctl.cueState({ done: true });
    ctl.setMode('timeline', ANSWER_MS);
  });
  const [guess, setGuess] = useState(() =>
    typeof earlier === 'number' ? earlier : Math.min(quiz.max, Math.max(quiz.min, quiz.start)),
  );
  // v2 rules.minutes_guess false: no question, the answer from the start.
  useRevealOnly(ctl, !view.guess, ANSWER_MS);
  const [answered, setAnswered] = useState(earlier !== null || !view.guess);
  const inputId = useId();
  const f = minutesFrame(reduced ? 1 : t, answered);

  const lock = () => {
    if (answered) return;
    ctl.cue('softTap');
    ctl.cueState({ done: true });
    setAnswered(true);
    ctl.setMode('timeline', ANSWER_MS);
    ctl.answer(guess, { correct: isClose(guess, view.minutes, quiz.tolerance) });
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
  const said = !view.guess
    ? null
    : isClose(guess, view.minutes, quiz.tolerance)
      ? C.guessedClose(g)
      : C.guessedOff(g);
  const ticket = ticketOf(view, total);
  // v2 under two hours has no ticket: the seconds line takes its place and beat.
  const seconds = C.minutesSeconds(formatCount(view.minutes * 60));
  const hide = 1 - f.underline;

  return (
    <div className={styles.answer}>
      <div className={cx(wrap.mono, styles.kicker)}>{C.minutesKicker}</div>
      <p className="sr-only">
        {C.minutesSaid(formatCount(view.minutes))}
        {ticket ? ` ${ticket.closing}` : ` ${seconds}`}
      </p>
      {said && (
        <p className={cx(wrap.ital, styles.said)} style={{ opacity: f.guessLine }}>
          {said}
        </p>
      )}
      <p className={cx(wrap.disp, styles.minutes)} aria-hidden>
        {formatCount(countUp(view.minutes, f.count))}
      </p>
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
      <p className={styles.spent} style={{ opacity: f.sub }} aria-hidden>
        {C.minutesSpent}
      </p>

      {ticket ? (
        <Ticket ticket={ticket} f={f} />
      ) : (
        <p
          className={cx(wrap.ital, styles.seconds)}
          style={{ opacity: f.ticket, transform: `translateY(${f.ticketY.toFixed(1)}px)` }}
          aria-hidden
        >
          {seconds}
        </p>
      )}
    </div>
  );
}

/** What the ticket under the answer says: the edition's unit (v1) or the flights (v2). */
type TicketWords = {
  head: string;
  total: string;
  icon: IconName;
  count: number;
  name: string;
  each: string;
  /** Each card's small line; null draws the number alone. */
  cardLine: string | null;
  closing: string;
};

function ticketOf(view: MinutesView, total: string): TicketWords | null {
  const t = view.ticket;
  if (!t) return null;
  if (t === 'comparison') {
    const cmp = view.comparison;
    return {
      head: C.sameTimeIn(ticketUnit(C.sameTimeIn, cmp.unitLabel, total)),
      total,
      icon: 'school',
      count: cmp.count,
      name: cmp.unitLabel,
      each: C.eachUnit(formatCount(cmp.unitMinutes)),
      cardLine: C.unitMin(formatCount(cmp.unitMinutes)),
      closing: cmp.closing,
    };
  }
  return {
    head: C.travelHead,
    total,
    icon: 'flight',
    count: t.count,
    name: C.travelRoute[t.route],
    each: C.travelEach[t.route],
    cardLine: null,
    closing: C.travelLine(t.route, t.count, t.almost),
  };
}

/** The ticket (LetterV2/V3's lecture ticket, as drawn), for either kind of unit. Read once, by the summary. */
function Ticket({ ticket: k, f }: { ticket: TicketWords; f: ReturnType<typeof minutesFrame> }) {
  const cards = k.count <= CARD_LIMIT;
  const cells = Math.min(k.count, cards ? CARD_LIMIT : BLOCK_LIMIT);
  return (
    <div
      className={styles.ticket}
      style={{
        opacity: f.ticket,
        transform: `translateY(${f.ticketY.toFixed(1)}px) rotate(-1.5deg)`,
      }}
      aria-hidden
    >
      <div className={styles.ticketHead}>
        <span className={wrap.mono}>{k.head}</span>
        <span className={cx(wrap.mono, styles.total)}>{k.total}</span>
      </div>
      <div className={styles.unitRow}>
        <span className={styles.unitIcon}>
          <Icon name={k.icon} size={30} />
        </span>
        <span className={cx(wrap.disp, styles.unitCount)}>
          {formatCount(Math.round(k.count * f.units))}
        </span>
        <span className={styles.unitName}>
          {k.name}
          <br />
          <span className={cx(wrap.mono, styles.unitEach)}>{k.each}</span>
        </span>
      </div>
      <div className={cards ? styles.cards : styles.blocks}>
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
                  {k.cardLine && (
                    <span className={cx(wrap.mono, styles.cardMin)}>{k.cardLine}</span>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className={styles.closing} style={{ opacity: f.caption }}>
        {k.closing}
      </p>
    </div>
  );
}

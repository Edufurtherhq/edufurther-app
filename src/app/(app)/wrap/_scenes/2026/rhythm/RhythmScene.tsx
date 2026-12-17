'use client';

import { useState } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { weekdayName } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import { Stamp } from '../stamp/Stamp';
import { splitLastWord } from '../stamp/stampView';
import {
  ANSWER_MS,
  fractionOf,
  isRightDay,
  rhythmFrame,
  sessionsIn,
  topDays,
  weekdayBars,
  type RhythmView,
} from './rhythmFrame';
import { useEarlierAnswer } from '../shared/useEarlierAnswer';
import { useRevealOnly } from '../shared/useRevealOnly';
import styles from './RhythmScene.module.css';

const DAYS = [1, 2, 3, 4, 5, 6, 7];
// The star over the favourite bar: from its top, 6px right of its centre, as drawn (LetterV2).
const STAR =
  '0,-29 2.7,-21.7 10.5,-21.4 4.4,-16.6 6.5,-9.1 0,-13.4 -6.5,-9.1 -4.4,-16.6 -10.5,-21.4 -2.7,-21.7';

/** Stamp 3 (LetterV2 "Midweek Ally"): the week's seven bars, the favourite dark with a star. The carousel's page 5 draws it too. */
export function WeekArt({ weekdays, favourite }: { weekdays: number[]; favourite: number }) {
  const bars = weekdayBars(weekdays);
  return (
    <g>
      <rect x="7" y="7" width="166" height="206" rx="2" className={styles.frameLine} />
      <path d="M22,164 L158,164" className={styles.base} />
      {bars.map((h, i) => (
        <rect
          key={i}
          x={30 + i * 18}
          y={164 - h}
          width="12"
          height={h}
          rx="3"
          className={styles.dayBar}
          data-favourite={i + 1 === favourite || undefined}
        />
      ))}
      <polygon
        points={STAR}
        transform={`translate(${42 + (favourite - 1) * 18}, ${164 - (bars[favourite - 1] ?? 0)})`}
        className={styles.star}
      />
    </g>
  );
}

/**
 * The week on its own, when no stamp carries it (no stamp 3 this year): the
 * stamp's seven bars in the page's ink, the top days full, each day's initial
 * under its bar.
 */
function WeekChart({ weekdays, top }: { weekdays: number[]; top: number[] }) {
  const bars = weekdayBars(weekdays);
  const said = DAYS.map((iso, i) => `${weekdayName(iso)} ${weekdays[i] ?? 0}`).join(', ');
  return (
    <svg
      className={styles.week}
      width="252"
      height="150"
      viewBox="0 0 168 100"
      role="img"
      aria-label={C.weekChart(said)}
    >
      {bars.map((h, i) => (
        <rect
          key={i}
          x={6 + i * 23}
          y={84 - (h * 76) / 96}
          width="14"
          height={(h * 76) / 96}
          rx="3"
          className={styles.weekBar}
          data-top={top.includes(i + 1) || undefined}
        />
      ))}
      {DAYS.map((iso, i) => (
        <text key={iso} x={13 + i * 23} y="98" textAnchor="middle" className={styles.weekDay}>
          {weekdayName(iso, 'narrow')}
        </text>
      ))}
    </svg>
  );
}

/**
 * Scene 13, your mentoring rhythm (LetterV2/V3.dc.html). It asks which day
 * they mentored most; a pick restarts the timeline on the answer (12 s),
 * reacts, names the real day with its share, and drops stamp 3.
 */
export function RhythmScene({ t, reduced, view, ctl }: SceneProps<RhythmView>) {
  // Back on the quiz after a pick in this playback: the pick, as left.
  const earlier = useEarlierAnswer(ctl, 'rhythm', (iso) => {
    ctl.cueState({ done: true, wrong: typeof iso !== 'number' || !isRightDay(view, iso) });
    ctl.setMode('timeline', ANSWER_MS);
  });
  const [picked, setPicked] = useState<number | null>(typeof earlier === 'number' ? earlier : null);
  // v2 rules.day_guess false: no question; the day is stated, with no guess to react to.
  const direct = !view.dayGuess;
  useRevealOnly(ctl, direct, ANSWER_MS);
  const answered = picked !== null || direct;
  const f = rhythmFrame(reduced ? 1 : t, answered);
  // The day named is always the server's: on a tie, the tied day with the most
  // recent session, which takes the stamp; a pick tied with it is still right
  // (owner, 17 Dec).
  const shown = view.favouriteDay;
  const day = weekdayName(shown);
  const top = topDays(view.weekdays);

  const pick = (iso: number) => {
    if (answered) return;
    const wrong = !isRightDay(view, iso);
    ctl.cue('softTap');
    ctl.cueState({ done: true, wrong });
    setPicked(iso);
    ctl.setMode('timeline', ANSWER_MS);
    ctl.answer(iso, { correct: !wrong });
  };

  if (!answered) {
    return (
      <div className={styles.scene}>
        <div className={cx(wrap.mono, styles.kicker)}>{C.rhythmKicker}</div>
        {/* Typed in for the eye; said once, whole, for a screen reader. */}
        <h2 className="sr-only">{C.dayAsk}</h2>
        <div className={cx(wrap.head, styles.ask)} aria-hidden>
          {typed(C.dayAsk, f.question)}
          {f.askCaret && !reduced && <span className={wrap.caret} />}
        </div>
        <div className={styles.days} style={{ opacity: f.buttons }}>
          {DAYS.map((iso) => (
            <button
              key={iso}
              type="button"
              className={cx(wrap.focus, styles.day)}
              aria-label={weekdayName(iso)}
              onClick={() => pick(iso)}
            >
              {weekdayName(iso, 'narrow')}
            </button>
          ))}
        </div>
        <div
          className={cx(wrap.mono, wrap.hint, styles.tap)}
          style={{ opacity: f.buttons }}
          aria-hidden
        >
          {C.tapDay}
        </div>
      </div>
    );
  }

  const react =
    picked === null
      ? C.dayLead
      : isRightDay(view, picked)
        ? C.dayRight
        : C.dayWrong(weekdayName(picked));
  const share = C.dayShare(fractionOf(view.favouriteDayPct), view.favouriteDayPct, day);
  const stamp = view.stamp;
  const single = sessionsIn(view.weekdays) === 1;
  const tie = !single && top.length > 1 && top.includes(shown);
  // No stamp to carry the week: the first half stays, with the week under it.
  const first = stamp ? { opacity: f.firstOpacity, y: f.firstY } : { opacity: 1, y: 0 };
  const [nameLead, nameLast] = stamp ? splitLastWord(stamp.name) : ['', ''];
  const of = stamp ? C.stampOf(stamp.n, stamp.of) : '';

  return (
    <div className={styles.scene}>
      <div className={cx(wrap.mono, styles.kicker)}>{C.rhythmKicker}</div>
      <p className="sr-only">{single ? C.daySingle(day) : C.rhythmSaid(day)}</p>
      <div className={styles.answer}>
        <div
          className={styles.first}
          style={{ opacity: first.opacity, transform: `translateY(${first.y.toFixed(1)}px)` }}
        >
          <div className={cx(wrap.ital, styles.react)} aria-hidden>
            {typed(react, f.react)}
          </div>
          <span className="sr-only">{react}</span>
          <div
            className={cx(wrap.disp, styles.dayName)}
            style={{ opacity: f.dayOpacity, transform: `translateY(${f.dayY.toFixed(1)}px)` }}
            // Said by the summary above.
            aria-hidden
          >
            {day}.
          </div>
          <div
            className={styles.underline}
            style={{ transform: `scaleX(${f.underline.toFixed(3)})` }}
            aria-hidden
          />
          <p className={styles.share} style={{ opacity: f.share }}>
            {single ? (
              C.daySingle(day)
            ) : tie ? (
              `${C.dayTie(
                top.map((iso) => weekdayName(iso)),
                view.weekdays[shown - 1] ?? 0,
              )} ${C.dayRecent(day, Boolean(stamp))}`
            ) : (
              <>
                {share.lead}
                <span className={styles.pct}>{share.pct}</span>
                {share.rest}
              </>
            )}
          </p>
          {!stamp && (
            <div style={{ opacity: f.share }}>
              <WeekChart weekdays={view.weekdays} top={top} />
            </div>
          )}
        </div>

        {stamp && (
          <div className={styles.second}>
            <div className={cx(wrap.head, styles.makes)} aria-hidden>
              {typed(C.makesYou, f.makes)}
              {f.makesCaret && !reduced && <span className={wrap.caret} />}
            </div>
            <span className="sr-only">{C.makesYou}</span>
            <div className={cx(wrap.mono, styles.label)} aria-hidden>
              {typed(of, f.label)}
            </div>
            <span className="sr-only">{of}</span>
            <Stamp
              className={styles.stamp}
              name={stamp.name}
              sub={stamp.sub}
              face="mint"
              nameSize={24}
              tilt={-3}
              drop={f.drop}
              art={<WeekArt weekdays={view.weekdays} favourite={shown} />}
              icon={stamp.icon}
              badge={stamp.key}
            />
            <div
              className={cx(wrap.disp, styles.name)}
              style={{ opacity: f.name, transform: `translateY(${f.nameY.toFixed(1)}px)` }}
              aria-hidden
            >
              {nameLead}
              <span className={cx(wrap.ital, styles.nameLast)}>{nameLast}.</span>
            </div>
            <div className={cx(wrap.ital, styles.cap)} style={{ opacity: f.cap }}>
              {stamp.caption1}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { track } from '@/lib/analytics/track';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount, formatDecimal, signed } from '@/lib/utils/format';
import { EVENT_CUES } from '@/lib/wrap/sound';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { LetterGoals, SceneProps } from '../../../_engine/types';
import { Confetti } from '../shared/Confetti';
import { goalsFrame } from './goalsFrame';
import { goalDelta, stepGoal, type GoalRow, type GoalsView } from './goalsView';
import styles from './GoalsScene.module.css';

/** The answer's length after "Set my 2027 goals" (LetterV2 anim(7000)). */
export const SET_MS = 7000;

const LABEL = { mentees: C.goalMentees, hours: C.goalHours, sessions: C.goalSessions } as const;

/**
 * Next year's goals (LetterV2/V3.dc.html scene 15). It waits: three steppers,
 * "Set my 2027 goals" and "Skip for now". Set saves them (PUT …/me/goals),
 * then the stamp drops and the letter moves on; Skip moves on. Once the
 * letter is sealed they can't change (the server answers 409), so they show
 * read-only. A revisit with goals already set shows them locked in.
 */
export function GoalsScene({ t, reduced, view, ctl }: SceneProps<GoalsView>) {
  const next = view.year + 1;
  const [values, setValues] = useState<LetterGoals>(view.start);
  const [saved, setSaved] = useState<LetterGoals | null>(view.saved);
  const [sealed, setSealed] = useState(view.sealed);
  const [busy, setBusy] = useState(false);
  // Goals switched off (the write answers 404): retrying can't work, so only Skip stays.
  const [off, setOff] = useState(false);
  // Said aloud once the goals lock in; focus moves to the answer, since the
  // Set button it was on is gone.
  const [said, setSaid] = useState('');
  const answerRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  // Sealed mid-visit (409): Set and Skip go, so focus goes to the line saying why.
  const [sealedNow, setSealedNow] = useState(false);
  const done = saved !== null;
  const f = goalsFrame(reduced ? 1 : t, done);

  // Already set (a revisit) or sealed: nothing to ask, the scene plays on.
  const settled = useRef(false);
  useEffect(() => {
    if (settled.current) return;
    settled.current = true;
    if (view.saved) {
      ctl.cueState({ done: true });
      ctl.setMode('timeline', SET_MS);
    } else if (view.sealed) {
      ctl.setMode('dwell');
    }
  }, [view.saved, view.sealed, ctl]);

  const step = (row: GoalRow, dir: -1 | 1) => {
    const v = stepGoal(row, values[row.key], dir);
    if (v === values[row.key] || sealed) return;
    ctl.cue(EVENT_CUES.tap);
    setValues((cur) => ({ ...cur, [row.key]: v }));
  };

  const set = async () => {
    if (busy || done || sealed) return;
    ctl.cue(EVENT_CUES.tap);
    setBusy(true);
    const outcome = await ctl.saveGoals(values);
    setBusy(false);
    if (outcome === 'ok') {
      setSaved(values);
      setSaid(
        C.goalsLockedSaid(
          C.goalValue(formatCount(values.mentees), C.goalUnit.mentees),
          C.goalValue(formatCount(values.hours), C.goalUnit.hours),
          C.goalValue(formatCount(values.sessions), C.goalUnit.sessions),
        ),
      );
      ctl.cueState({ done: true });
      ctl.setMode('timeline', SET_MS);
    } else if (outcome === 'off') {
      setOff(true);
      ctl.toast(C.goalsOff);
    } else if (outcome === 'sealed') {
      setSealed(true);
      setSealedNow(true);
      ctl.toast(C.goalsSealed);
      ctl.setMode('dwell');
    } else {
      ctl.toast(outcome === 'invalid' ? C.goalsInvalid : C.goalsFailed);
    }
  };

  // After a save the Set button unmounts: focus goes to the answer, not <body>.
  useEffect(() => {
    if (said) answerRef.current?.focus({ preventScroll: true });
  }, [said]);
  useEffect(() => {
    if (sealedNow) subRef.current?.focus({ preventScroll: true });
  }, [sealedNow]);
  // Goals off: Set is gone, so focus goes to Skip, the one way on.
  useEffect(() => {
    if (off) skipRef.current?.focus({ preventScroll: true });
  }, [off]);

  const skip = () => {
    ctl.cue(EVENT_CUES.tap);
    track('wrap_goals_skipped', { edition: view.edition });
    ctl.next();
  };

  const kicker = reduced ? C.goalsKicker : typed(C.goalsKicker, f.kicker);
  const headline = (
    <>
      {C.goalsTitle[0]}
      <span className={styles.gold}>{next}</span>
      {C.goalsTitle[1]}
      <span className={cx(wrap.ital, styles.now)}>{C.goalsTitle[2]}</span>
    </>
  );

  return (
    <div className={styles.scene}>
      <div className={styles.dawn} style={{ opacity: f.dawnOpacity }} aria-hidden />
      <div
        className={cx(wrap.disp, styles.big)}
        style={{ opacity: f.bigOpacity, transform: `translateY(${f.bigY.toFixed(1)}px)` }}
        aria-hidden
      >
        {next}
      </div>

      <div
        className={styles.head}
        style={{ transform: `translateY(${(f.headTop - 92).toFixed(1)}px)` }}
      >
        <p className={cx(wrap.mono, styles.kicker)}>{kicker}</p>
        <div
          className={styles.titleBox}
          style={{ opacity: f.headOpacity, transform: `translateY(${f.headY.toFixed(1)}px)` }}
        >
          <h1 className={cx(wrap.head, styles.title)} style={{ opacity: f.up }}>
            {headline}
          </h1>
          <p
            className={cx(wrap.head, styles.title, styles.titleLarge)}
            style={{ opacity: 1 - f.up }}
            aria-hidden
          >
            {headline}
          </p>
        </div>
        <p
          ref={subRef}
          tabIndex={-1}
          className={styles.sub}
          style={{ opacity: (sealed || off) && !done ? 1 : f.subOpacity }}
        >
          {sealed && !done ? C.goalsSealed : off && !done ? C.goalsOff : C.goalsSub}
        </p>
      </div>

      {!done && (
        <>
          <ul className={styles.rows}>
            {view.rows.map((row, i) => {
              const m = f.rows[i];
              const v = values[row.key];
              const unit = C.goalUnit[row.key];
              const shown = formatCount(v);
              const delta = goalDelta(row, v);
              const atMin = sealed || v <= row.min;
              const atMax = sealed || v >= row.max;
              return (
                <li
                  key={row.key}
                  className={styles.row}
                  style={{
                    opacity: m?.opacity ?? 1,
                    transform: `translateY(${(m?.y ?? 0).toFixed(1)}px)`,
                    pointerEvents: m?.live ? 'auto' : 'none',
                  }}
                >
                  <span className={cx(styles.tint, styles[row.tint])}>
                    <Icon name={row.icon} size={22} />
                  </span>
                  <span className={styles.what}>
                    <span className={styles.label}>{LABEL[row.key]}</span>
                    <span className={styles.meta}>
                      <span className={cx(wrap.mono, styles.last)}>
                        {C.goalLast(view.year, row.last === null ? '0' : formatDecimal(row.last))}
                      </span>
                      <span
                        className={cx(
                          wrap.mono,
                          styles.delta,
                          delta === null || delta === 0
                            ? styles.deltaSame
                            : delta > 0
                              ? styles.deltaUp
                              : styles.deltaDown,
                        )}
                      >
                        {delta === null ? C.goalNew : signed(delta, `${Math.abs(delta)}%`)}
                      </span>
                    </span>
                  </span>
                  <span className={styles.stepper}>
                    <button
                      type="button"
                      className={cx(styles.ibtn, styles.dec, wrap.focus)}
                      aria-label={C.goalFewer(unit, shown)}
                      aria-disabled={atMin || undefined}
                      onClick={() => step(row, -1)}
                    >
                      <Icon name="remove" size={22} />
                    </button>
                    <span className={cx(wrap.disp, styles.value)} role="status">
                      <span aria-hidden>{shown}</span>
                      <span className="sr-only">{C.goalValue(shown, unit)}</span>
                    </span>
                    <button
                      type="button"
                      className={cx(styles.ibtn, styles.inc, wrap.focus)}
                      aria-label={C.goalMore(unit, shown)}
                      aria-disabled={atMax || undefined}
                      onClick={() => step(row, 1)}
                    >
                      <Icon name="add" size={22} />
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>

          {!sealed && (
            <div
              className={styles.cta}
              style={{ opacity: f.ctaOpacity, pointerEvents: f.ctaLive ? 'auto' : 'none' }}
            >
              {!off && (
                <button
                  type="button"
                  className={cx(wrap.btn, wrap.btnMint)}
                  aria-busy={busy || undefined}
                  onClick={set}
                >
                  {C.setGoals(next)}
                </button>
              )}
              <button
                type="button"
                ref={skipRef}
                className={cx(styles.skip, wrap.focus)}
                onClick={skip}
              >
                {C.skipGoals}
              </button>
            </div>
          )}
        </>
      )}

      {done && saved && (
        <div className={styles.done} ref={answerRef} tabIndex={-1}>
          <div
            className={styles.stamp}
            style={{
              opacity: f.stamp.opacity,
              transform: `translateY(${f.stamp.y.toFixed(1)}px) rotate(-3deg) rotate(${f.stamp.rotate.toFixed(2)}deg) scale(${f.stamp.scale.toFixed(3)})`,
              // The shadow lifts and lands with it, as the letter's other stamps (stamp/Stamp).
              filter: `drop-shadow(0 ${f.stamp.shadowY.toFixed(1)}px ${f.stamp.shadowBlur.toFixed(1)}px rgba(9, 22, 35, ${f.stamp.shadowAlpha.toFixed(3)}))`,
            }}
          >
            <div className={cx(wrap.pf, styles.stampPaper)}>
              <div className={styles.stampFace}>
                <span className={styles.stampRule} aria-hidden />
                <span className={cx(wrap.mono, styles.stampFor)}>{C.goalsFor}</span>
                <span className={cx(wrap.disp, styles.stampYear)}>{next}</span>
                <span className={styles.stampLine} aria-hidden />
                <span className={cx(wrap.head, styles.stampGoals)}>
                  {C.goalValue(formatCount(saved.mentees), C.goalUnit.mentees)}
                  <br />
                  {C.goalValue(formatCount(saved.hours), C.goalUnit.hours)}
                  <br />
                  {C.goalValue(formatCount(saved.sessions), C.goalUnit.sessions)}
                </span>
              </div>
            </div>
          </div>
          <p
            className={cx(wrap.disp, styles.locked)}
            style={{ opacity: f.lockOpacity, transform: `translateY(${f.lockY.toFixed(1)}px)` }}
          >
            {C.lockedIn[0]}
            <span className={cx(wrap.ital, styles.lockedEm)}>{C.lockedIn[1]}</span>
          </p>
          <p className={styles.cheer} style={{ opacity: f.lock2Opacity }}>
            {C.cheering}
          </p>
        </div>
      )}

      <p className="sr-only" role="status">
        {said}
      </p>
      {!reduced && <Confetti pieces={f.confetti} />}
    </div>
  );
}

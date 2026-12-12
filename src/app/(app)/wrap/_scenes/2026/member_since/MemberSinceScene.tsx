'use client';

import type { CSSProperties } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import { countUp } from '../frame';
import { Stamp } from '../stamp/Stamp';
import { memberSinceFrame, type MemberSinceView } from './memberSinceFrame';
import styles from './MemberSinceScene.module.css';

const fade = (o: number, y = 0): CSSProperties => ({
  opacity: o,
  transform: y ? `translateY(${y.toFixed(1)}px)` : undefined,
});

/** Stamp 1's art (LetterV2): a pale disc, a dotted ring, the frame and the rule over its line. */
const FOUNDING_ART = (
  <g>
    <circle cx="90" cy="116" r="60" className={styles.glow} />
    <circle cx="90" cy="116" r="72" className={styles.dots} />
    <rect x="7" y="7" width="166" height="206" rx="2" className={styles.frameLine} />
    <path d="M7,186 L173,186" className={styles.rule} />
  </g>
);

/**
 * Scene 2, member since and stamp 1 (LetterV2/V3.dc.html, as drawn). The day
 * they joined and their all-time figures count in on the pale ground; then a
 * deep-blue circle opens over them and the first stamp drops in. Reduced
 * motion: where the scene ends, the stamp at rest.
 */
export function MemberSinceScene({ t, reduced, view }: SceneProps<MemberSinceView>) {
  const f = memberSinceFrame(reduced ? 1 : t);
  const { stats, firstSession: first } = view;
  const s = view.stamp;
  const said = first
    ? C.firstSessionSaid(`${first.weekday}, ${first.date}`)
    : view.since
      ? C.memberSinceSaid(view.since.monthYear)
      : null;
  const of = s ? C.stampOf(s.slot, s.of) : '';

  return (
    <div className={styles.scene}>
      {said && <p className="sr-only">{said}</p>}
      {/* Covered by the circle (opacity 0): not read out then. */}
      <div
        className={styles.intro}
        style={fade(f.introOpacity, f.introY)}
        aria-hidden={f.introOpacity === 0}
      >
        <div className={cx(wrap.mono, styles.kicker)} style={fade(f.kicker)}>
          {first ? C.firstSession : C.memberSince}
        </div>
        {first ? (
          <h2
            className={cx(wrap.head, styles.headline)}
            style={fade(f.headline, f.headlineY)}
            aria-hidden
          >
            <span className={cx(wrap.ital, styles.month)}>
              {C.firstSessionOn(first.weekday, first.date)}
            </span>
          </h2>
        ) : (
          view.since && (
            <h2 className={cx(wrap.head, styles.headline)} style={fade(f.headline, f.headlineY)}>
              {C.storyStarted(view.since.weekday)}
              <span className={cx(wrap.ital, styles.month)}>
                {C.storyMonth(view.since.monthYear)}
              </span>
            </h2>
          )
        )}
        <p className={styles.sub} style={fade(f.sub)}>
          {first ? C.firstSessionSub : C.knowYou}
        </p>
        {stats.length > 0 && (
          <div className={styles.stats}>
            {stats.map((st, i) => {
              const at = f.stats[i] ?? { p: 1, opacity: 1 };
              return (
                <div key={st.label} className={styles.stat} style={fade(at.opacity)}>
                  <p className={cx(wrap.disp, styles.figure)}>{formatCount(countUp(st.n, at.p))}</p>
                  <p className={styles.figureLabel}>{st.label}</p>
                </div>
              );
            })}
          </div>
        )}
        {stats.length > 0 && (
          <p className={cx(wrap.ital, styles.counting)} style={fade(f.stillCounting)}>
            {C.stillCounting}
          </p>
        )}
      </div>

      {s && (
        <>
          <div
            className={styles.circle}
            style={{ transform: `scale(${f.wipe.toFixed(4)})` }}
            aria-hidden
          />
          <div className={styles.found} style={fade(f.stampOn)} aria-hidden={f.stampOn === 0}>
            <h2 className={cx(wrap.head, styles.line)} style={fade(f.line, f.lineY)}>
              {C.belongs}
              <span className={cx(wrap.ital, styles.toYou)}>{C.toYou}</span>
            </h2>
            {/* Typed in for the eye; said once, whole, for a screen reader. */}
            <div className={cx(wrap.mono, styles.label)} aria-hidden>
              {reduced ? of : typed(of, f.label)}
            </div>
            <span className="sr-only">{of}</span>
            <Stamp
              className={styles.stamp}
              name={s.name}
              sub={s.sub}
              face="gold"
              nameSize="kicker"
              figure={String(s.slot)}
              tilt={-3}
              drop={f.stamp}
              art={FOUNDING_ART}
              icon={s.icon}
            />
            <p className={cx(wrap.ital, styles.caption1)} style={fade(f.caption1)}>
              {s.caption1}
            </p>
            {s.caption2 && (
              <p className={styles.caption2} style={fade(f.caption2)}>
                {s.caption2}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

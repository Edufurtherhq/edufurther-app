'use client';

import type { CSSProperties } from 'react';
import type { WrapStamp } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import { countUp } from '../frame';
import { Stamp } from '../stamp/Stamp';
import { memberSinceFrame } from './memberSinceFrame';
import styles from './MemberSinceScene.module.css';

export type MemberSinceView = {
  /** The day they joined, as words; null if the date didn't parse. */
  since: { weekday: string; monthYear: string } | null;
  allTime: { months: number; mentees: number; sessions: number };
  /** Stamp 1 (slot 1), or null when the edition has none. */
  stamp: WrapStamp | null;
  stampCount: number;
};

const fade = (o: number, y = 0): CSSProperties => ({
  opacity: o,
  transform: y ? `translateY(${y.toFixed(1)}px)` : undefined,
});

/**
 * Scene 2, member since and stamp 1 (LetterV2.dc.html, as drawn). The date
 * they joined and their all-time figures count in; then a deep-blue circle
 * opens over them and the first stamp drops in. Reduced motion: the stamp,
 * at rest, which is where the scene ends.
 */
export function MemberSinceScene({ t, reduced, view }: SceneProps<MemberSinceView>) {
  const f = memberSinceFrame(reduced ? 1 : t);
  const stats = [
    { n: view.allTime.months, label: C.allTimeMonths },
    { n: view.allTime.mentees, label: C.allTimeMentees },
    { n: view.allTime.sessions, label: C.allTimeSessions },
  ];
  const s = view.stamp;
  const label = s ? C.stampOf(s.slot, view.stampCount) : '';

  return (
    <div className={styles.scene}>
      {/* Gone (opacity 0) once the circle has covered it: not read out then. */}
      <div className={styles.intro} style={fade(f.introOpacity, f.introY)} aria-hidden={f.introOpacity === 0}>
        <div className={cx(wrap.mono, styles.kicker)} style={fade(f.kicker)}>
          {C.memberSince}
        </div>
        {view.since && (
          <h2 className={cx(wrap.head, styles.headline)} style={fade(f.headline, f.headlineY)}>
            {C.storyStarted(view.since.weekday)}
            <span className={cx(wrap.ital, styles.month)}>{C.storyMonth(view.since.monthYear)}</span>
          </h2>
        )}
        <p className={styles.sub} style={fade(f.sub)}>
          {C.knowYou}
        </p>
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
        <p className={cx(wrap.ital, styles.counting)} style={fade(f.stillCounting)}>
          {C.stillCounting}
        </p>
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
            <div className={cx(wrap.mono, styles.label)}>
              {reduced ? label : typed(label, f.label)}
            </div>
            <Stamp
              drop={f.stamp}
              tilt={-3}
              label={C.stampLabel(s.name, s.sub)}
              className={styles.stamp}
            >
              <FoundingArt stamp={s} />
            </Stamp>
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

/** Stamp 1's art: gold, a dotted ring, the slot's numeral. */
function FoundingArt({ stamp }: { stamp: WrapStamp }) {
  return (
    <div className={styles.art}>
      <svg width="180" height="220" viewBox="0 0 180 220" className={styles.artLines}>
        <circle cx="90" cy="116" r="60" className={styles.glow} />
        <circle cx="90" cy="116" r="72" className={styles.dots} />
        <rect x="7" y="7" width="166" height="206" rx="2" className={styles.frame} />
        <path d="M7,186 L173,186" className={styles.rule} />
      </svg>
      <div className={cx(wrap.mono, styles.artName)}>{stamp.name}</div>
      <div className={cx(wrap.disp, styles.artNumeral)}>{stamp.slot}</div>
      <div className={cx(wrap.mono, styles.artSub)}>{stamp.sub}</div>
    </div>
  );
}

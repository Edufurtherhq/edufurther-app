'use client';

import type { CSSProperties } from 'react';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { formatCount } from '@/lib/utils/format';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { Figure } from '../Figure';
import { figureFit, px } from '../motion';
import { Sweep } from '../Sweep';
import ty from '../type.module.css';
import { halves, minutesFrame, type MinutesView } from './minutesFrame';
import styles from './MinutesScene.module.css';

/** The ring, on its 420 box: centre 210, radius 196, a 10 stroke. */
const C0 = 210;
const R = 196;

/**
 * Scene 5, the minutes (PlatformWrap.dc.html s3): the year's mentoring
 * minutes counted round a ring, then the same time as hours and days. Read
 * as one heading; the drawn pieces are hidden from screen readers. Reduced
 * motion: the last frame.
 */
export function MinutesScene({ t, reduced, view }: SceneProps<MinutesView>) {
  const f = minutesFrame(reduced ? 1 : t, view);
  const total = formatCount(view.minutes);
  const hoursLine = C.minutesHours(formatCount(view.hours), view.hours);
  // No days line under half a day: "0 days" says nothing.
  const daysLine = view.days > 0 ? C.minutesDays(halves(view.days), view.days) : null;
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.minutesHeading(total, hoursLine, daysLine)}</h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.minutesKicker}
      </div>

      <svg width="420" height="420" viewBox="0 0 420 420" className={styles.ring} aria-hidden>
        <circle cx={C0} cy={C0} r={R} className={styles.track} />
        <Sweep cx={C0} cy={C0} r={R + 10} turn={f.ring}>
          <circle cx={C0} cy={C0} r={R} className={styles.progress} />
        </Sweep>
        {/* The arc's round ends: one at 12 o'clock, one riding its tip. */}
        {f.ring > 0 && (
          <>
            <circle cx={C0} cy={C0 - R} r="5" className={styles.cap} />
            <circle
              cx={C0}
              cy={C0 - R}
              r="5"
              className={styles.cap}
              transform={`rotate(${(f.ring * 360).toFixed(2)} ${C0} ${C0})`}
            />
          </>
        )}
        <circle
          cx={C0}
          cy={C0}
          r="172"
          className={styles.dots}
          transform={`rotate(-90 ${C0} ${C0})`}
        />
      </svg>

      <div className={styles.centre} aria-hidden>
        <div
          className={cx(wrap.disp, ty.disp, ty.figure, styles.count)}
          style={{ '--wrap-fit': figureFit(total, 4.6) } as CSSProperties}
        >
          <Figure n={f.count} />
        </div>
        <div className={cx(wrap.mono, ty.mono, styles.unit)}>{C.minutesUnit}</div>
      </div>

      <div className={styles.lines} aria-hidden>
        <div
          className={cx(wrap.head, ty.head, styles.hours)}
          style={{ opacity: f.hoursOpacity, transform: `translateY(${px(f.hoursY)})` }}
        >
          {hoursLine}
        </div>
        {daysLine && (
          <div
            className={cx(wrap.ital, ty.ital, styles.days)}
            style={{ opacity: f.daysOpacity, transform: `translateY(${px(f.daysY)})` }}
          >
            {daysLine}
          </div>
        )}
      </div>
    </div>
  );
}

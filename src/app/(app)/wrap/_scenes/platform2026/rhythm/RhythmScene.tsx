'use client';

import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { monthName, weekdayName } from '@/lib/utils/format';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { px } from '../motion';
import ty from '../type.module.css';
import { dayShares, rhythmFrame, type RhythmView } from './rhythmFrame';
import styles from './RhythmScene.module.css';

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

/**
 * Scene 9, the rhythm (PlatformWrap.dc.html s6): the weekday mentoring
 * happened most, over a bar per day, and the busiest month, over a dot per
 * month. Bars are against the busiest day, as drawn; they grow by scaleY
 * from their final height. Read as one heading; the drawing is hidden from
 * screen readers. Reduced motion: the last frame.
 */
export function RhythmScene({ t, reduced, view }: SceneProps<RhythmView>) {
  const f = rhythmFrame(reduced ? 1 : t, view.weekdays.length);
  const shares = dayShares(view.weekdays);
  const day = weekdayName(view.favouriteDay);
  const month = monthName(view.busiestMonth);
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.rhythmHeading(day, month)}</h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.rhythmKicker}
      </div>

      <div
        className={cx(wrap.head, ty.head, styles.dayLine)}
        style={{ opacity: f.dayOpacity, transform: `translateY(${px(f.dayY)})` }}
        aria-hidden
      >
        <span className={cx(wrap.ital, ty.ital, styles.day)}>{C.rhythmDay(day)}</span>
        {C.rhythmDayEnd}
      </div>

      <div className={styles.days} aria-hidden>
        {shares.map((share, i) => {
          const fav = i + 1 === view.favouriteDay;
          return (
            <div key={i} className={styles.dayCol}>
              <div
                className={cx(styles.bar, fav && styles.barFav, fav && f.dayGlow && styles.glow)}
                style={{
                  height: `${(share * 100).toFixed(1)}%`,
                  transform: `scaleY(${(f.bars[i] ?? 1).toFixed(3)})`,
                }}
              />
              <span className={cx(wrap.mono, styles.dayLabel)}>{weekdayName(i + 1, 'narrow')}</span>
            </div>
          );
        })}
      </div>

      <div
        className={styles.monthBlock}
        style={{ opacity: f.monthOpacity, transform: `translateY(${px(f.monthY)})` }}
        aria-hidden
      >
        <div className={cx(wrap.head, ty.head, styles.monthLine)}>
          {C.rhythmMonthLead}
          <span className={cx(wrap.ital, ty.ital, styles.month)}>{month}</span>
          {C.rhythmMonthEnd}
        </div>
        <div className={styles.months}>
          {MONTHS.map((m) => {
            const busiest = m === view.busiestMonth;
            return (
              <div key={m} className={styles.monthCol}>
                <span
                  className={cx(
                    styles.dot,
                    busiest && styles.dotBusiest,
                    busiest && f.monthLit && styles.dotLit,
                    busiest && f.monthGlow && styles.dotGlow,
                  )}
                  style={busiest ? { transform: `scale(${f.monthScale.toFixed(3)})` } : undefined}
                />
                <span className={cx(wrap.mono, styles.monthLabel)}>{monthName(m, 'narrow')}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

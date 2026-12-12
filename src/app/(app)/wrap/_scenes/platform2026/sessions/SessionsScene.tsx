'use client';

import type { CSSProperties } from 'react';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { formatCount } from '@/lib/utils/format';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { Figure } from '../Figure';
import { figureFit, px } from '../motion';
import ty from '../type.module.css';
import { Clock } from './Clock';
import { reducedTime, sessionsFrame, type SessionsView } from './sessionsFrame';
import styles from './SessionsScene.module.css';

/**
 * Scene 6, the sessions (PlatformWrap.dc.html s4), in two phases: the
 * sessions booked this year over a grid of every session ever booked and
 * this year's share of them; then the average session as a clock. Booked
 * sessions only, as drawn (owner): the payload's held count is not shown.
 * Read as one heading; the drawn pieces are hidden from screen readers.
 * Reduced motion: each phase at rest, cut from one to the other half way
 * through the page's reading time (reducedTime).
 */
export function SessionsScene({ t, reduced, dwell = 0, view }: SceneProps<SessionsView>) {
  const f = sessionsFrame(reduced ? reducedTime(dwell) : t, view);
  const booked = formatCount(view.booked);
  const avg = formatCount(view.avgMinutes);
  const earlierCells = view.cells.earlier;
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">
        {C.sessionsHeading(booked, view.booked, view.year, view.sharePct, avg)}
      </h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.sessionsKicker}
      </div>

      <div
        className={styles.booked}
        style={{ opacity: f.aOpacity, transform: `translateY(${px(f.aY)})` }}
        aria-hidden
      >
        <div
          className={cx(wrap.disp, ty.disp, ty.figure, styles.count)}
          style={{ '--wrap-fit': figureFit(booked, 3) } as CSSProperties}
        >
          <Figure n={f.count} />
        </div>
        <div className={cx(wrap.head, ty.head, styles.unit)}>
          {C.sessionsUnit(view.year, view.booked)}
        </div>
      </div>

      <div className={styles.grid} style={{ opacity: f.aOpacity }} aria-hidden>
        {f.cells.map((o, i) => (
          <span
            key={i}
            className={i < earlierCells ? styles.cellEarlier : styles.cellYear}
            style={{ opacity: o }}
          />
        ))}
      </div>
      <div className={cx(wrap.mono, styles.legend)} style={{ opacity: f.aOpacity }} aria-hidden>
        <span className={styles.key}>
          <span className={styles.swatchYear} />
          {view.year}
        </span>
        {view.earlierLabel && (
          <span className={styles.key}>
            <span className={styles.swatchEarlier} />
            {view.earlierLabel}
          </span>
        )}
      </div>

      <div
        className={styles.share}
        style={{ opacity: f.shareOpacity, transform: `translateY(${px(f.shareY)})` }}
        aria-hidden
      >
        <div className={cx(wrap.head, ty.head, styles.shareLine)}>
          {C.sessionsShare}
          <span className={styles.pill}>{view.sharePct}%</span>
          {C.sessionsShareEnd}
        </div>
        <div className={cx(wrap.ital, ty.ital, styles.shareEnd)}>{C.sessionsShareLine}</div>
      </div>

      <div
        className={styles.average}
        style={{ opacity: f.bOpacity, transform: `translateY(${px(f.bY)})` }}
        aria-hidden
      >
        <Clock turn={f.turn} scale={f.clockScale} />
        <div className={styles.avgRow}>
          <span
            className={cx(wrap.disp, ty.disp, ty.figure, styles.avg)}
            style={{ '--wrap-fit': figureFit(avg, 2) } as CSSProperties}
          >
            <Figure n={f.avg} />
          </span>
          <span className={cx(wrap.head, ty.head, styles.avgUnit)}>
            {C.sessionsAvgUnit(view.avgMinutes)}
          </span>
        </div>
        <div
          className={cx(wrap.head, ty.head, styles.avgLine)}
          style={{ opacity: f.avgLineOpacity }}
        >
          {C.sessionsAvgLine}
        </div>
      </div>

      <div
        className={cx(wrap.ital, ty.ital, styles.caption)}
        style={{ opacity: f.captionOpacity, transform: `translateY(${px(f.captionY)})` }}
        aria-hidden
      >
        {C.sessionsCaption}
      </div>
    </div>
  );
}

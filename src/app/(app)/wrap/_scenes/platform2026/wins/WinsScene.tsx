'use client';

import type { CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { formatCount } from '@/lib/utils/format';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { Figure } from '../Figure';
import { figureFit, px } from '../motion';
import ty from '../type.module.css';
import { WINS_STAMPS, stampLook, winsFrame, type WinsView } from './winsFrame';
import styles from './WinsScene.module.css';

/**
 * Scene 10, the wins (PlatformWrap.dc.html s7): the admissions and
 * scholarships the team counted, a perforated stamp for each (eight at most,
 * the design's sheet), and the team's caption, else the PRD's line with the
 * count. Read as one heading; the drawn pieces are hidden from screen
 * readers. Reduced motion: the last frame.
 */
export function WinsScene({ t, reduced, view }: SceneProps<WinsView>) {
  const stamps = Math.min(view.wins, WINS_STAMPS);
  const f = winsFrame(reduced ? 1 : t, stamps);
  const wins = formatCount(view.wins);
  const caption = view.line ?? C.winsCaption(wins, view.wins);
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.winsHeading(wins, view.wins, caption)}</h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.winsKicker}
      </div>

      <div
        className={cx(wrap.disp, ty.disp, ty.figure, styles.count)}
        style={
          {
            '--wrap-fit': figureFit(wins, 1),
            transform: `scale(${f.countScale.toFixed(3)})`,
          } as CSSProperties
        }
        aria-hidden
      >
        <Figure n={view.wins} />
      </div>

      <div
        className={cx(wrap.head, ty.head, styles.unit)}
        style={{ opacity: f.unitOpacity }}
        aria-hidden
      >
        {C.winsUnit(view.wins)}
        <span className={cx(wrap.ital, ty.ital, styles.unitEnd)}>{C.winsUnitEnd}</span>
      </div>

      <div className={styles.sheet} aria-hidden>
        {f.stamps.map((m, i) => {
          const look = stampLook(i);
          return (
            <div
              key={i}
              className={styles.stamp}
              style={{
                opacity: m.opacity,
                transform: `translateY(${px(m.y)}) rotate(${m.rotate.toFixed(1)}deg) scale(${m.scale.toFixed(3)})`,
              }}
            >
              <div className={cx(wrap.pf, styles.paper)}>
                <div className={styles.face} data-face={look.face}>
                  <Icon name={look.icon} size={34} />
                  <span className={cx(wrap.mono, styles.stampLabel)}>{C.winsStamp(view.year)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={cx(wrap.ital, ty.ital, styles.caption)}
        style={{ opacity: f.captionOpacity }}
        aria-hidden
      >
        {caption}
      </div>
    </div>
  );
}

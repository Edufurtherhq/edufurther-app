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
import { menteesFrame, type MenteesView } from './menteesFrame';
import styles from './MenteesScene.module.css';

/**
 * Scene 2, the mentees (PlatformWrap.dc.html s2b): how many mentees were
 * served, the line, and a field of people rippling in. Read as one heading;
 * the drawn pieces are hidden from screen readers. Reduced motion: the last
 * frame.
 */
export function MenteesScene({ t, reduced, view }: SceneProps<MenteesView>) {
  const f = menteesFrame(reduced ? 1 : t, view);
  const total = formatCount(view.mentees);
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.menteesHeading(total, view.year)}</h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.menteesKicker(view.year)}
      </div>
      <div
        className={cx(wrap.disp, ty.disp, ty.figure, styles.count)}
        style={
          {
            '--wrap-fit': figureFit(total, 3),
            transform: `scale(${f.countScale.toFixed(3)})`,
          } as CSSProperties
        }
        aria-hidden
      >
        <Figure n={f.count} />
      </div>
      <div
        className={cx(wrap.head, ty.head, styles.line)}
        style={{ opacity: f.lineOpacity, transform: `translateY(${px(f.lineY)})` }}
        aria-hidden
      >
        {C.menteesLine}
        <span className={cx(wrap.ital, ty.ital, styles.lineEnd)}>{C.menteesLineEnd}</span>
      </div>

      <div className={styles.people} aria-hidden>
        {f.people.map((p, i) => (
          <div
            key={i}
            style={{
              opacity: p.opacity,
              transform: `translateY(${px(p.y)}) scale(${p.scale.toFixed(3)})`,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 34 34" className={styles.person}>
              <circle cx="17" cy="10" r="6.5" />
              <path d="M5,32 C5,23 10,18.5 17,18.5 C24,18.5 29,23 29,32 Z" />
            </svg>
          </div>
        ))}
      </div>

      <div
        className={cx(wrap.ital, ty.ital, styles.caption)}
        style={{ opacity: f.captionOpacity }}
        aria-hidden
      >
        {C.menteesCaption}
      </div>
    </div>
  );
}

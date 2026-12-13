'use client';

import { Icon } from '@/components/atoms/Icon/Icon';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { px } from '../motion';
import ty from '../type.module.css';
import { shippedFrame, type ShippedView } from './shippedFrame';
import styles from './ShippedScene.module.css';

/**
 * Scene 12, what we shipped (PlatformWrap.dc.html s9): the team's period,
 * "And we rebuilt EduFurther from the ground up." and their list, the first
 * row in gold. Read as a heading and a list; the icons are hidden.
 * Reduced motion: the last frame.
 */
export function ShippedScene({ t, reduced, view }: SceneProps<ShippedView>) {
  const f = shippedFrame(reduced ? 1 : t, view.items.length);
  return (
    <div className={cx(ty.root, styles.scene)}>
      {view.period && (
        <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
          {view.period}
        </div>
      )}

      <h2
        className={cx(wrap.head, ty.head, styles.head)}
        style={{ opacity: f.headOpacity, transform: `translateY(${px(f.headY)})` }}
      >
        {view.period && <span className="sr-only">{`${view.period}. `}</span>}
        {C.shippedLead}
        <span className={cx(wrap.ital, ty.ital, styles.headEnd)}>{C.shippedLeadEnd}</span>
      </h2>

      <ul className={styles.list} aria-label={C.shippedList}>
        {view.items.map((item, i) => {
          const m = f.rows[i]!;
          return (
            <li
              key={i}
              className={styles.row}
              data-first={i === 0 || undefined}
              style={{ opacity: m.opacity, transform: `translateX(${px(m.x)})` }}
            >
              <Icon name={item.icon} size={20} />
              <span className={styles.name}>{item.name}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

'use client';

import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { titleFrame, type TitleView } from './titleFrame';
import styles from './TitleScene.module.css';

const px = (n: number) => `${n.toFixed(1)}px`;

/**
 * Scene 1, the title (PlatformWrap.dc.html s1): "EduFurther presents", the
 * year's two halves sliding in from either side, "Wrapped." and the line,
 * over the airmail stripe. Read as one heading; the drawn pieces are hidden
 * from screen readers. Reduced motion: the last frame, the stripe still.
 */
export function TitleScene({ t, reduced, view }: SceneProps<TitleView>) {
  const f = titleFrame(reduced ? 1 : t);
  return (
    <div className={styles.scene}>
      <div
        className={styles.stripe}
        style={{ transform: `rotate(-7deg) translateX(${px(f.stripeX)})` }}
        aria-hidden
      >
        <div className={cx(styles.stripeRun, !reduced && wrap.drift)} />
      </div>

      <h1 className="sr-only">{C.titleHeading(view.year)}</h1>

      <div
        className={cx(wrap.mono, styles.kicker)}
        style={{ opacity: f.kickerOpacity }}
        aria-hidden
      >
        {C.presents}
      </div>
      <div
        className={cx(wrap.disp, styles.year, styles.head)}
        style={{ transform: `translateX(${px(f.headX)})` }}
        aria-hidden
      >
        {view.head}
      </div>
      <div
        className={cx(wrap.disp, styles.year, styles.tail)}
        style={{ transform: `translateX(${px(f.tailX)})` }}
        aria-hidden
      >
        {view.tail}
      </div>
      <div
        className={cx(wrap.ital, styles.wrapped)}
        style={{ opacity: f.wrappedOpacity, transform: `translateY(${px(f.wrappedY)})` }}
        aria-hidden
      >
        {C.wrappedWord}
      </div>
      <div className={styles.sub} style={{ opacity: f.subOpacity }} aria-hidden>
        {C.tagline}
      </div>
    </div>
  );
}

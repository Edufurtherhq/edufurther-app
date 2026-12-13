'use client';

import type { CSSProperties } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { px } from '../motion';
import ty from '../type.module.css';
import { outroFrame, type OutroView } from './outroFrame';
import styles from './OutroScene.module.css';

/**
 * Scene 14, the outro (PlatformWrap.dc.html s10): an airmail border, slow
 * gold rays, "Thank you, mentors & mentees", "Here's to" the next year,
 * "Let's get further, together." and the logo. Read as one heading.
 * Reduced motion: the last frame, the rays still.
 */
export function OutroScene({ t, reduced, view }: SceneProps<OutroView>) {
  const f = outroFrame(reduced ? 1 : t);
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.outroHeading(view.next)}</h2>

      <div className={styles.border} style={{ opacity: f.frameOpacity }} aria-hidden />
      <div className={styles.panel} aria-hidden />
      <div
        className={cx(wrap.raysDisc, styles.sun, !reduced && wrap.rays)}
        style={{ opacity: f.raysOpacity, '--wrap-anim-duration': '60s' } as CSSProperties}
        aria-hidden
      />

      <div className={styles.block} aria-hidden>
        <div className={cx(wrap.mono, ty.mono, styles.kicker)} style={{ opacity: f.kickerOpacity }}>
          {C.outroKicker}
        </div>
        <div
          className={cx(wrap.disp, ty.disp, styles.lead)}
          style={{ opacity: f.leadOpacity, transform: `translateY(${px(f.leadY)})` }}
        >
          {C.outroLead}
        </div>
        <div
          className={cx(wrap.disp, ty.disp, styles.year)}
          style={{ opacity: f.yearOpacity, transform: `scale(${f.yearScale.toFixed(3)})` }}
        >
          {view.next}
        </div>
        <div className={cx(wrap.ital, ty.ital, styles.line)} style={{ opacity: f.lineOpacity }}>
          {C.outroLine}
        </div>
      </div>

      <div className={styles.logo} style={{ opacity: f.logoOpacity }} aria-hidden>
        <BrandLogo width={300} height={40} className={styles.logoImg} />
      </div>
    </div>
  );
}

'use client';

import type { CSSProperties } from 'react';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { px } from '../motion';
import ty from '../type.module.css';
import { faceRows, faceSlot, reducedTime, thanksFrame, type ThanksView } from './thanksFrame';
import styles from './ThanksScene.module.css';

/**
 * Scene 13, thank you, mentors (PlatformWrap.dc.html s9b): "To all of our
 * mentors…", up to sixteen of them (a photo or their initial, and their
 * first name), then "We say thank you." Read as one heading naming them;
 * the drawing is hidden from screen readers. Mentors only: no mentee's face
 * or name reaches this scene. Reduced motion: the faces at rest, the two
 * lines one after the other through the page's reading time.
 */
export function ThanksScene({ t, reduced, dwell = 0, view }: SceneProps<ThanksView>) {
  const f = thanksFrame(reduced ? reducedTime(dwell) : t, view.faces.length, reduced);
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.thanksHeading(view.faces.map((m) => m.firstName))}</h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.thanksKicker}
      </div>

      <div
        className={cx(wrap.disp, ty.disp, styles.line)}
        style={{ opacity: f.firstOpacity, transform: `translateY(${px(f.firstY)})` }}
        aria-hidden
      >
        {C.thanksLead}
        <span className={cx(wrap.ital, ty.ital, styles.lineEnd)}>{C.thanksLeadEnd}</span>
      </div>
      <div
        className={cx(wrap.disp, ty.disp, styles.line)}
        style={{ opacity: f.thanksOpacity, transform: `translateY(${px(f.thanksY)})` }}
        aria-hidden
      >
        {C.thanksSay}
        <span className={cx(wrap.ital, ty.ital, styles.lineEnd)}>{C.thanksSayEnd}</span>
      </div>

      <div
        className={styles.faces}
        style={{ '--face-rows': faceRows(view.faces.length) } as CSSProperties}
        aria-hidden
      >
        {view.faces.map((m, i) => {
          const slot = faceSlot(i);
          const k = f.faces[i]!;
          return (
            <div
              key={i}
              className={styles.faceBox}
              data-ground={slot.ground}
              style={{
                left: slot.left,
                top: slot.top,
                opacity: k.opacity,
                transform: `translateY(${px(k.y)}) scale(${k.scale.toFixed(3)})`,
              }}
            >
              <Avatar
                tone="plain"
                initials={m.firstName.slice(0, 1).toUpperCase()}
                src={m.avatarUrl}
                alt=""
                className={styles.face}
              />
              <div className={styles.name} style={{ opacity: k.nameOpacity }}>
                {m.firstName}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

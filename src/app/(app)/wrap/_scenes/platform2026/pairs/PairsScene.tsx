'use client';

import type { CSSProperties } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { formatCount } from '@/lib/utils/format';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { Figure } from '../Figure';
import { figureFit } from '../motion';
import ty from '../type.module.css';
import { NET } from './network';
import { pairsFrame, type PairsView } from './pairsFrame';
import styles from './PairsScene.module.css';

const f2 = (n: number) => n.toFixed(2);

/**
 * Scene 4, the pairs (PlatformWrap.dc.html s2): how many mentor–mentee pairs
 * were matched, over a network of mentors (inner ring) and mentees (outer
 * ring) joined round the EduFurther mark. Every mark moves by transform: a
 * line draws out by scaling along its length. Read as one heading; the
 * drawing is hidden from screen readers. Reduced motion: the last frame.
 */
export function PairsScene({ t, reduced, view }: SceneProps<PairsView>) {
  const f = pairsFrame(reduced ? 1 : t, view);
  const pairs = formatCount(view.pairs);
  const mentors = formatCount(view.mentors);
  const mentees = formatCount(view.mentees);
  const { net } = view;
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.pairsHeading(pairs, mentors, mentees)}</h2>

      <div className={styles.head} style={{ opacity: f.headOpacity }} aria-hidden>
        <div className={cx(wrap.mono, ty.mono, styles.kicker)}>
          {C.pairsKicker(mentors, mentees)}
        </div>
        <div className={styles.row}>
          <span
            className={cx(wrap.disp, ty.disp, ty.figure, styles.count)}
            style={{ '--wrap-fit': figureFit(pairs, 3) } as CSSProperties}
          >
            <Figure n={f.count} />
          </span>
          <span className={cx(wrap.head, ty.head, styles.unit)}>
            {C.pairsUnit}
            <br />
            {C.pairsUnitEnd}
          </span>
        </div>
      </div>

      <svg
        width="540"
        height="960"
        viewBox="0 0 540 960"
        className={styles.net}
        style={{ opacity: f.netOpacity }}
        aria-hidden
      >
        {net.lines.map((l, i) => (
          <line
            key={i}
            x2={l.len}
            className={styles.line}
            vectorEffect="non-scaling-stroke"
            transform={`translate(${f2(l.x)} ${f2(l.y)}) rotate(${f2(l.angle)}) scale(${(f.lines[i]?.scale ?? 1).toFixed(3)} 1)`}
          />
        ))}
        {net.mentees.map((d, i) => (
          <circle
            key={i}
            r="3.2"
            className={styles.mentee}
            opacity={f.mentees[i]?.opacity}
            transform={`translate(${f2(d.x)} ${f2(d.y)}) scale(${(f.mentees[i]?.scale ?? 1).toFixed(3)})`}
          />
        ))}
        {net.mentors.map((d, i) => (
          <circle
            key={i}
            r="7"
            className={styles.mentor}
            opacity={f.mentors[i]?.opacity}
            transform={`translate(${f2(d.x)} ${f2(d.y)}) scale(${(f.mentors[i]?.scale ?? 1).toFixed(3)})`}
          />
        ))}
        <circle cx={NET.cx} cy={NET.cy} r="46" className={styles.hub} opacity={f.hubOpacity} />
      </svg>
      <div className={styles.mark} style={{ opacity: f.hubOpacity }} aria-hidden>
        <span className={styles.disc}>
          <BrandLogo variant="mark" width={48} height={21} />
        </span>
      </div>

      <div
        className={cx(wrap.ital, ty.ital, styles.caption)}
        style={{ opacity: f.captionOpacity }}
        aria-hidden
      >
        {C.pairsCaption}
      </div>
    </div>
  );
}

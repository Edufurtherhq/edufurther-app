'use client';

import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { px } from '../motion';
import ty from '../type.module.css';
import { lastWord } from '../words';
import {
  HUB,
  curvePath,
  curves,
  destinationTops,
  journeysFrame,
  originTops,
  type Dot,
  type JourneysView,
} from './journeysFrame';
import styles from './JourneysScene.module.css';

const f1 = (n: number) => n.toFixed(1);

/**
 * Scene 8, the journeys (PlatformWrap.dc.html s5): where mentees come from,
 * their paths running into the EduFurther mark and out to where they hope to
 * study. The headline is the team's line (else a neutral one), its last word
 * in italic as drawn. Paths draw by their dash (the letter's momentum line
 * does the same); dots travel them by transform. Read as one heading; the
 * drawing is hidden from screen readers. Reduced motion: the last frame,
 * without the travelling dots.
 */
export function JourneysScene({ t, reduced, view }: SceneProps<JourneysView>) {
  const f = journeysFrame(reduced ? 1 : t, view);
  const { from, to } = curves(view);
  const oTops = originTops(view.origins.length);
  const dTops = destinationTops(view.destinations.length);
  const [lead, last] = lastWord(view.headline);
  const dots = (list: Dot[], cls: string) =>
    reduced
      ? null
      : list.map((d, i) => (
          <circle
            key={i}
            r="3.5"
            className={cls}
            opacity={d.opacity.toFixed(3)}
            transform={`translate(${f1(d.x)} ${f1(d.y)})`}
          />
        ));
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">
        {C.journeysHeading(view.headline, view.origins, view.destinations)}
      </h2>

      <div
        className={cx(wrap.head, ty.head, styles.headline)}
        style={{ opacity: f.headOpacity }}
        aria-hidden
      >
        {lead}
        <span className={cx(wrap.ital, ty.ital, styles.headlineEnd)}>{last}</span>
      </div>

      <svg width="540" height="960" viewBox="0 0 540 960" className={styles.map} aria-hidden>
        {from.map((c, k) => (
          <path
            key={`f${k}`}
            d={curvePath(c)}
            className={styles.fromPath}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={(1 - (f.from[k] ?? 1)).toFixed(3)}
          />
        ))}
        {to.map((c, k) => (
          <path
            key={`t${k}`}
            d={curvePath(c)}
            className={styles.toPath}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={(1 - (f.to[k] ?? 1)).toFixed(3)}
          />
        ))}
        {dots(f.fromDots, styles.fromDot!)}
        {dots(f.toDots, styles.toDot!)}
        <circle cx={HUB.x} cy={HUB.y} r="30" className={styles.hub} opacity={f.hubOpacity} />
      </svg>
      <div className={styles.mark} style={{ opacity: f.hubOpacity }} aria-hidden>
        <BrandLogo variant="mark" width={40} height={17} />
      </div>

      {view.origins.map((name, i) => {
        const o = f.origins[i]!;
        return (
          <div
            key={`o${name}`}
            className={cx(wrap.head, ty.head, styles.origin)}
            style={{ top: oTops[i], opacity: o.opacity, transform: `translateX(${px(o.x)})` }}
            aria-hidden
          >
            {name}
          </div>
        );
      })}
      {view.destinations.map((name, i) => {
        const d = f.destinations[i]!;
        return (
          <div
            key={`d${name}`}
            className={cx(wrap.head, styles.destination)}
            style={{ top: dTops[i], opacity: d.opacity, transform: `translateX(${px(d.x)})` }}
            aria-hidden
          >
            {name}
          </div>
        );
      })}

      <div className={styles.end} style={{ opacity: f.endOpacity }} aria-hidden>
        <span className={cx(wrap.head, ty.head, styles.endLead)}>{C.journeysEnd}</span>
        <span className={cx(wrap.ital, ty.ital, styles.endItal)}>{C.journeysEndItal}</span>
      </div>
    </div>
  );
}

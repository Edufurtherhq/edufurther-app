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
import { GLOBE } from './globe';
import { mentorsFrame, type MentorsView } from './mentorsFrame';
import styles from './MentorsScene.module.css';

const { cx: GX, cy: GY, r: GR } = GLOBE;
/** The globe's parallels (cy, rx, ry), as drawn. */
const PARALLELS = [
  [440, 155, 22],
  [500, 188, 30],
  [560, 196, 34],
  [620, 188, 30],
  [680, 155, 22],
] as const;
/** The pins' dot colours, in turn: mint, gold, blue. */
const TONES = [styles.tone0, styles.tone1, styles.tone2];

/**
 * Scene 3, the mentors worldwide (PlatformWrap.dc.html s2m): how many
 * mentors gave their time, then a turning globe with a pin for each country
 * they mentor from. Read as one heading naming every country; the drawing is
 * hidden from screen readers. Reduced motion: the last frame, the globe still.
 */
export function MentorsScene({ t, reduced, view }: SceneProps<MentorsView>) {
  const pills = view.pins.length + (view.more > 0 ? 1 : 0);
  const f = mentorsFrame(reduced ? 1 : t, view.mentors, pills);
  const total = formatCount(view.mentors);
  const pinStyle = (i: number, x: number, y: number) => {
    const p = f.pins[i];
    return {
      left: px(x),
      top: px(y),
      opacity: p?.opacity ?? 1,
      transform: `translate(-50%, -50%) scale(${(p?.scale ?? 1).toFixed(3)})`,
    };
  };
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">{C.mentorsHeading(total, view.countries)}</h2>

      <div
        className={styles.phaseA}
        style={{ opacity: f.countOpacity, transform: `translateY(${px(f.countY)})` }}
        aria-hidden
      >
        <div
          className={cx(wrap.disp, ty.disp, ty.figure, styles.count)}
          style={{ '--wrap-fit': figureFit(total, 2) } as CSSProperties}
        >
          <Figure n={f.count} />
        </div>
        <div className={cx(wrap.head, ty.head, styles.gave)}>
          {C.mentorsGave}
          <br />
          <span className={cx(wrap.ital, ty.ital, styles.gaveEnd)}>{C.mentorsTime}</span>
        </div>
      </div>

      <div
        className={styles.phaseB}
        style={{ opacity: f.headOpacity, transform: `translateY(${px(f.headY)})` }}
        aria-hidden
      >
        <div className={cx(wrap.mono, ty.mono, styles.kicker)}>{C.mentorsCount(total)}</div>
        <div className={cx(wrap.head, ty.head, styles.world)}>
          {C.mentorsWorld}
          <span className={cx(wrap.ital, ty.ital, styles.worldEnd)}>{C.mentorsWorldEnd}</span>
        </div>
      </div>

      <svg
        width="540"
        height="960"
        viewBox="0 0 540 960"
        className={styles.globe}
        style={{ opacity: f.globeOpacity }}
        aria-hidden
      >
        <circle cx={GX} cy={GY} r={GR} className={styles.rim} />
        {f.meridians.map((k, i) => (
          <ellipse
            key={i}
            cx={GX}
            cy={GY}
            rx={GR}
            ry={GR}
            className={styles.meridian}
            vectorEffect="non-scaling-stroke"
            transform={`translate(${GX} ${GY}) scale(${Math.max(k, 0.001).toFixed(3)} 1) translate(${-GX} ${-GY})`}
          />
        ))}
        {PARALLELS.map(([cy, rx, ry]) => (
          <ellipse key={cy} cx={GX} cy={cy} rx={rx} ry={ry} className={styles.parallel} />
        ))}
      </svg>

      {view.pins.map((pin, i) => (
        <div key={pin.code} className={styles.pin} style={pinStyle(i, pin.x, pin.y)} aria-hidden>
          <span className={cx(styles.dot, TONES[i % TONES.length])} />
          <span className={styles.name}>{pin.name}</span>
        </div>
      ))}
      {view.more > 0 && (
        <div
          className={cx(styles.pin, styles.more)}
          style={pinStyle(view.pins.length, GX, 792)}
          aria-hidden
        >
          <span className={styles.name}>{C.moreCountries(view.more)}</span>
        </div>
      )}

      <div
        className={cx(wrap.ital, ty.ital, styles.caption)}
        style={{ opacity: f.captionOpacity }}
        aria-hidden
      >
        {C.mentorsCaption}
      </div>
    </div>
  );
}

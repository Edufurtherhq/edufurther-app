import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { StampDrop } from '../frame';
import styles from './Stamp.module.css';

export type StampProps = {
  /** Where the drop is (frame.ts stampDrop). */
  drop: StampDrop;
  /** The stamp's own tilt at rest, degrees (stamp 1: -3, stamp 2: 3). */
  tilt: number;
  /** Read out in place of the art: "Founding mentor, Est. 2024". */
  label: string;
  /** The art inside the perforated paper edge (180×220 at full size). */
  children: ReactNode;
  className?: string;
};

/**
 * One of the letter's three postage stamps (LetterV2.dc.html .pf stamps), as
 * it drops onto the page. The paper, the perforated edge and the shadow are
 * here; each stamp's art is its scene's. The shadow is its own blurred layer
 * that rises and fades with the lift, so the drop is transform and opacity.
 */
export function Stamp({ drop, tilt, label, children, className }: StampProps) {
  const style: CSSProperties = {
    opacity: drop.opacity,
    transform: `translateY(${drop.y.toFixed(1)}px) rotate(${tilt}deg) rotate(${drop.rotate.toFixed(2)}deg) scale(${drop.scale.toFixed(3)})`,
  };
  const shadow: CSSProperties = {
    opacity: 0.35 - 0.17 * drop.lift,
    transform: `translateY(${(6 + 18 * drop.lift).toFixed(1)}px) scale(${(1 + 0.06 * drop.lift).toFixed(3)})`,
  };
  return (
    <div className={cx(styles.stamp, className)} style={style} role="img" aria-label={label}>
      <div className={styles.shadow} style={shadow} aria-hidden />
      <div className={cx(wrap.pf, styles.paper)} aria-hidden>
        <div className={styles.art}>{children}</div>
      </div>
    </div>
  );
}

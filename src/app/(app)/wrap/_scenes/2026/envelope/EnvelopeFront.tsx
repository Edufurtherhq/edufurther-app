import type { CSSProperties } from 'react';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import { WrapSeal } from '../../../_parts/WrapSeal';
import styles from './EnvelopeScene.module.css';

export const FLAP = 'M0,8 Q0,0 8,0 L312,0 Q320,0 320,8 L170,112 Q160,119 150,112 Z';

/**
 * The envelope's front (LetterV2 scene 0, as drawn): the airmail edge, the
 * paper, its folds, the closed flap and the seal. The envelope scene opens
 * it; the stamps scene sticks the year's stamps on it. 320×210, decorative.
 */
export function EnvelopeFront({
  year,
  flapStyle,
  sealStyle,
  seal = true,
}: {
  year: number;
  flapStyle?: CSSProperties;
  sealStyle?: CSSProperties;
  /** The stamps scene leaves the seal off: the stamps take the front. */
  seal?: boolean;
}) {
  return (
    <>
      <div className={cx(wrap.air, styles.front)} />
      <div className={styles.frontPaper} />
      <svg width="320" height="210" viewBox="0 0 320 210" className={styles.folds}>
        <path d="M9,201 L140,104 M311,201 L180,104" />
      </svg>
      <div className={styles.flap} style={flapStyle}>
        <svg width="320" height="120" viewBox="0 0 320 120" className={styles.flapShadow}>
          <path d={FLAP} className={styles.flapFront} />
          <path d="M10,6 L160,108 L310,6" className={styles.flapLine} />
        </svg>
      </div>
      {seal && <WrapSeal year={year} size="lg" className={styles.seal} style={sealStyle} />}
    </>
  );
}

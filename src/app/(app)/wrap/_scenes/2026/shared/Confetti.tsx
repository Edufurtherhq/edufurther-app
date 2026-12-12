import type { CSSProperties } from 'react';
import type { ConfettiPiece } from '../frame';
import styles from './Confetti.module.css';

/**
 * A confetti burst drawn from confettiAt() (frame.ts). Decorative: hidden from
 * assistive tech, never in the way of a tap. Each piece moves by transform.
 */
export function Confetti({ pieces }: { pieces: readonly ConfettiPiece[] }) {
  if (pieces.length === 0) return null;
  return (
    <div className={styles.layer} aria-hidden>
      {pieces.map((c, i) => (
        <span
          key={i}
          className={styles.piece}
          style={
            {
              width: `${c.w}px`,
              height: `${c.h}px`,
              borderRadius: c.round ? '50%' : '1.5px',
              background: `var(${c.color})`,
              opacity: c.opacity.toFixed(3),
              transform: `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px) rotate(${c.rotate.toFixed(1)}deg) scaleX(${c.flip.toFixed(3)})`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

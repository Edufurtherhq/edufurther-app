import type { CSSProperties } from 'react';
import { cx } from '@/lib/utils/cx';
import styles from './Star.module.css';

/** px. Mentor Profile.dc.html: 10 (rating tile), 12 (reviews), 14 (header), 16 (reviews summary); ReviewModal.dc.html: 32 (the rating input). */
export type StarSize = 10 | 12 | 14 | 16 | 32;

type StarProps = {
  size?: StarSize;
  className?: string;
};

/**
 * The design's rating star (assets/star.svg): rounded points, drawn edge to
 * edge in its box. Not the icon font's "star", which is sharper and sits
 * inside its em box. Colour comes from `currentColor`. Always decorative —
 * the rating it belongs to carries the accessible text. Drawn as the design
 * draws it, a CSS mask: the glyph lives once in the stylesheet, not in the JS
 * of every page that shows a rating (first-load JS budget, PR 11).
 */
export function Star({ size = 14, className }: StarProps) {
  const style = { '--star-size': `${size}px` } as CSSProperties;
  return <span className={cx(styles.star, className)} style={style} aria-hidden />;
}

import { useId, type CSSProperties } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import styles from './WrapSeal.module.css';

/**
 * lg: the envelope scene's 128px seal; md: Home banner's 92px (Main.dc.html);
 * page: the carousel's 96px (CarouselV2/V3, pages 1 and 9);
 * sm: the final letter's 84px seal; xs: the recap poster's 34px (LetterV2).
 * The two small ones have no words round the rim.
 */
const LOGO = {
  lg: { width: 54, height: 23 },
  md: { width: 38, height: 16 },
  page: { width: 40, height: 17 },
  sm: { width: 38, height: 16 },
  xs: { width: 16, height: 7 },
} as const;

/**
 * The wax seal: a gold disc, "EDUFURTHER MENTOR WRAP 2026 ·" round its rim and
 * the brand mark in a cream centre. One drawing for the letter's envelope and
 * Home's banner; the caller places it (className) and moves it (style).
 * Decorative: always aria-hidden. Wrap code only (wrap mono font).
 */
export function WrapSeal({
  year,
  size,
  className,
  style,
}: {
  year: number;
  size: keyof typeof LOGO;
  className?: string;
  style?: CSSProperties;
}) {
  const ringId = useId();
  return (
    <div className={cx(styles.seal, styles[size], className)} style={style} aria-hidden>
      {/* Drawn on the 128 grid; md and page are the same drawing at 92 and 96px. */}
      {(size === 'lg' || size === 'md' || size === 'page') && (
        <svg viewBox="0 0 128 128" className={styles.ring}>
          <path id={ringId} d="M64,64 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" fill="none" />
          <text textLength="280" lengthAdjust="spacing">
            <textPath href={`#${ringId}`}>{C.sealRing(year)}</textPath>
          </text>
        </svg>
      )}
      <div className={styles.centre}>
        <BrandLogo variant="mark" {...LOGO[size]} />
      </div>
    </div>
  );
}

import { cx } from '@/lib/utils/cx';
import { Star, type StarSize } from './Star';
import styles from './StarRow.module.css';

type StarRowProps = {
  /** 0–5; rounded to whole stars (4.6 shows five). */
  rating: number;
  size?: StarSize;
  /**
   * The row's one accessible name ("Rated 4 out of 5"): it is then an image
   * with that name, never five stars read one by one. Leave it out only when
   * a wrapper already names the rating (TrackRecordCard's tile): the row is
   * then hidden from assistive tech.
   */
  label?: string;
  /** subtle: the unlit stars in the hairline grey, on a tinted tile. */
  offTone?: 'default' | 'subtle';
  /** Layout only (gap, margin, inline). */
  className?: string;
};

/**
 * A read-only rating as five stars (Mentor Profile.dc.html reviews, the
 * review preview, the reviews summary, the track-record tile, Session
 * quality). The rating input is StarRating; this is what it shows afterwards.
 */
export function StarRow({
  rating,
  size = 14,
  label,
  offTone = 'default',
  className,
}: StarRowProps) {
  const filled = Math.round(rating);
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <span className={cx(styles.row, className)} {...a11y}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= filled ? styles.on : offTone === 'subtle' ? styles.offSubtle : styles.off}
        />
      ))}
    </span>
  );
}

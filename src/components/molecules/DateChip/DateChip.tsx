import { cx } from '@/lib/utils/cx';
import { formatInZone } from '@/lib/utils/format';
import styles from './DateChip.module.css';

type DateChipProps = {
  /** The moment whose day the chip shows. */
  iso: string;
  /** The viewer's zone: the day reads in it, never the stored one. */
  timeZone: string;
  /**
   * `dashboard` (Mentor and Mentee Dashboard v2 "Next session"): month over day,
   * 56px, blue. `bookings` (Bookings.dc.html booking row): weekday over day,
   * 48px, ink.
   */
  look?: 'dashboard' | 'bookings';
  /**
   * Hidden from assistive tech, when the row's heading and time line already
   * say the full date (a booking row): it would read the same session twice.
   */
  decorative?: boolean;
};

/**
 * The day tile beside a session. Assistive tech hears the full date instead
 * ("October 4, 2026"): "Oct" then "4" reads poorly, and a time line alone can't
 * say which day a session weeks away falls on. Unless `decorative`.
 */
export function DateChip({ iso, timeZone, look = 'dashboard', decorative = false }: DateChipProps) {
  const bookings = look === 'bookings';
  return (
    <span
      className={cx(styles.chip, bookings && styles.bookings)}
      aria-hidden={decorative || undefined}
    >
      <span aria-hidden="true" className={styles.top}>
        {formatInZone(iso, timeZone, bookings ? { weekday: 'short' } : { month: 'short' })}
      </span>
      <span aria-hidden="true" className={styles.day}>
        {formatInZone(iso, timeZone, { day: 'numeric' })}
      </span>
      {!decorative && (
        <span className="sr-only">
          {formatInZone(iso, timeZone, { month: 'long', day: 'numeric', year: 'numeric' })}
        </span>
      )}
    </span>
  );
}

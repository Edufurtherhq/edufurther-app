import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { monthName } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import type { CalendarMonth } from './consistencyFrame';
import styles from './MonthCalendar.module.css';

/**
 * v2 `month_view` 'calendar' (four active months or fewer): a small Monday-first
 * calendar per month, the session dates inked one by one as `ink` goes 0 → 1.
 * No design yet (check with the designer). The dates are read out as a list.
 * One drawing for the consistency scene and the carousel's page 4; each caller
 * places it (`className`) and may size the month names (`monthClassName`).
 */
export function MonthCalendar({
  months,
  busiest,
  ink,
  className,
  monthClassName,
  chartLabel = C.calendarChart,
  alignTop = false,
}: {
  months: CalendarMonth[];
  /** The busiest months, 1–12 (every tied one; none on a steady year). */
  busiest: readonly number[];
  /** 0..1 across every inked date; 1 draws them all. */
  ink: number;
  className?: string;
  monthClassName?: string;
  /** The read-out's frame, given the dates: the letter's "Your sessions…" by default. */
  chartLabel?: (parts: string) => string;
  /** Months top-aligned, their names on one line (the carousel); the letter keeps the shared baseline. */
  alignTop?: boolean;
}) {
  const total = months.reduce((n, m) => n + m.inked.length, 0);
  const label = chartLabel(
    months
      .map((m) => C.calendarMonth(monthName(m.month), m.inked.map(String).join(', ')))
      .join('. '),
  );
  // Where each month's first inked date falls in the calendar-wide order.
  const offsets = months.map((_, i) => months.slice(0, i).reduce((n, m) => n + m.inked.length, 0));
  return (
    <div
      className={cx(styles.calendar, className)}
      data-align={alignTop ? 'top' : undefined}
      role="img"
      aria-label={label}
    >
      {months.map((m, mi) => (
        <div key={m.month} className={styles.cal}>
          <span
            className={cx(wrap.mono, styles.calMonth, monthClassName)}
            data-busiest={busiest.includes(m.month) || undefined}
          >
            {monthName(m.month, 'short')}
          </span>
          <div className={styles.calGrid}>
            {Array.from({ length: m.lead }, (_, i) => (
              <span key={`lead-${i}`} />
            ))}
            {Array.from({ length: m.days }, (_, i) => {
              const day = i + 1;
              if (!m.inked.includes(day)) return <span key={day} className={styles.calDay} />;
              // Inked in order across the whole calendar, each with a small pop.
              const k = (offsets[mi] ?? 0) + m.inked.indexOf(day);
              const p = Math.min(1, Math.max(0, ink * total - k));
              return (
                <span key={day} className={styles.calDay}>
                  <span
                    className={styles.calInk}
                    style={{
                      opacity: p,
                      transform: `scale(${(0.4 + 0.6 * p + 0.25 * Math.sin(Math.PI * p)).toFixed(3)})`,
                    }}
                  />
                </span>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

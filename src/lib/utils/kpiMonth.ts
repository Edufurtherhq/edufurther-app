import type { KpiTrend } from '@/components/molecules/KpiCard/KpiCard';
import { formatCount } from './format';

/**
 * A KPI card's "+N this month" from the UTC calendar month the backend sends
 * (`this_month` on /me/mentor-stats and /me/mentee-stats). Nothing at all when
 * the month is missing or N is 0: never "No change", which read as false for a
 * mentor with steady sessions (owner, 2026-12-10), and never a current vs
 * previous delta, whose drop would read as a discouraging negative.
 */
export function monthTrend(n: number | null | undefined, unit?: string): KpiTrend | undefined {
  if (n == null || n <= 0) return undefined;
  const count = formatCount(n);
  return {
    text: unit ? `+${count} ${unit} this month` : `+${count} this month`,
    icon: 'trending_up',
    tone: 'positive',
  };
}

/** The ⓘ under a time shown in minutes: "≈ 12.5 hours in total, shown in minutes for precision". */
export function minutesInfo(minutes: number): string {
  const hours = (minutes / 60).toLocaleString('en-US', { maximumFractionDigits: 1 });
  // Singular off the shown figure: 59 min rounds to "1" and reads "1 hour".
  return `≈ ${hours} ${hours === '1' ? 'hour' : 'hours'} in total, shown in minutes for precision`;
}

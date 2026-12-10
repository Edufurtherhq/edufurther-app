import type { KpiTrend } from '@/components/molecules/KpiCard/KpiCard';
import type { MenteeStats } from '@/lib/api/data/menteeHome';
import { formatCount } from '@/lib/utils/format';
import { minutesInfo, monthTrend } from '@/lib/utils/kpiMonth';

export type Kpi = {
  key: string;
  label: string;
  value: string | null;
  unit?: string;
  /** The ⓘ hint on the label row (Mentee Dashboard v2.dc.html HINT). */
  info?: string;
  trend?: KpiTrend;
  valueTone?: 'warning' | 'danger';
  /** A page link in the trend's place ("View missed"), as KpiCard's `link`. */
  link?: { label: string; href: string };
};

const str = (n: number | null) => (n == null ? null : String(n));

/** Where "View missed" goes: Bookings History with the Missed filter on (#415). */
export const MISSED_HREF = '/bookings?tab=history&filter=missed';

/**
 * The four progress tiles for a returning mentee, from /me/mentee-stats.
 *
 * Trends read "+N this month" from the UTC calendar month the backend sends
 * (`thisMonth`), through the same helper as Mentor Home: no line when it is
 * missing or 0, never a current vs previous delta. Time is in minutes, as on
 * Mentor Home (owner, 2026-12-10).
 */
export function returningKpis(s: MenteeStats): Kpi[] {
  const month = s.thisMonth;
  // Gate each trend on its all-time value being known too: a null value renders
  // "No data yet", and a trend under it would contradict the same card.
  const sessionsTrend = s.sessionsHeld != null ? monthTrend(month?.sessions) : undefined;
  const minutesTrend = s.minutesOfGuidance != null ? monthTrend(month?.minutes, 'min') : undefined;
  const missedWin = s.missedWindowDays;
  const missed = s.missedSessions;
  const missedInfo = `Sessions your mentor joined and you didn’t, in the last ${missedWin} days.`;
  // No "of 3" and no pause wording: the pause rule is undecided (#444, founder 25 Oct).
  const missedTile: Kpi =
    missed != null && missed > 0
      ? {
          key: 'missed',
          label: `Missed · ${missedWin} days`,
          value: String(missed),
          info: missedInfo,
          valueTone: missed >= 2 ? 'danger' : 'warning',
          link: { label: 'View missed', href: MISSED_HREF },
        }
      : {
          key: 'missed',
          label: 'Missed sessions',
          value: str(missed),
          info: missedInfo,
          trend:
            missed === 0
              ? { text: `None in ${missedWin} days`, icon: 'check_circle', tone: 'positive' }
              : undefined,
        };
  return [
    {
      key: 'sessions',
      label: 'Sessions held',
      value: str(s.sessionsHeld),
      info: 'Sessions you and your mentor both joined',
      trend: sessionsTrend,
    },
    // "View mentors" (opens Mentors you've met) is added by the screen, which owns the modal.
    {
      key: 'mentors',
      label: 'Mentors met',
      value: str(s.mentorsMet),
      info: 'Mentors you’ve completed at least one session with',
    },
    {
      key: 'time',
      label: 'Mentoring time',
      value: s.minutesOfGuidance == null ? null : formatCount(s.minutesOfGuidance),
      unit: 'min',
      info:
        s.minutesOfGuidance == null
          ? 'Total length of your completed sessions'
          : `Total length of your completed sessions. ${minutesInfo(s.minutesOfGuidance)}`,
      trend: minutesTrend,
    },
    missedTile,
  ];
}

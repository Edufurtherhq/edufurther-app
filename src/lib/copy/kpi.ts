/** A KPI card's month line and the ⓘ under a time shown in minutes (lib/utils/kpiMonth). */
export const KPI_COPY = {
  /** "+12 this month", "+90 min this month". */
  thisMonth: (count: string, unit?: string) =>
    unit ? `+${count} ${unit} this month` : `+${count} this month`,
  /** "≈ 12.5 hours in total, shown in minutes for precision". */
  minutesInfo: (hours: string) =>
    // Singular off the shown figure: 59 min rounds to "1" and reads "1 hour".
    `≈ ${hours} ${hours === '1' ? 'hour' : 'hours'} in total, shown in minutes for precision`,
} as const;

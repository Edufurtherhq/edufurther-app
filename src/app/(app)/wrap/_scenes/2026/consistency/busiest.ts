/**
 * The busiest month, read from the sessions per month rather than the
 * backend's single `busiest_month` (earliest on a tie). Owner, 15 Dec:
 * - one top month: it is the busiest;
 * - two or more months tie at the top: all of them are the busiest;
 * - two or more active months all equal, or four or more tied at the top:
 *   no peak, a steady pace.
 * A year with a single active month keeps that month as its busiest (agreed
 * with the backend: the letter's momentum line names it).
 */
export type Busiest =
  | { kind: 'peak'; /** 1–12, ascending. */ months: number[] }
  | {
      kind: 'steady';
      /** Sessions in each of `months`. */
      each: number;
      /** The months at that count, 1–12, ascending. */
      months: number[];
      /** Every active month is one of them. */
      all: boolean;
    };

export function busiestOf(months: readonly number[], fallback: number): Busiest {
  const top = Math.max(0, ...months);
  if (top <= 0) return { kind: 'peak', months: [Math.min(12, Math.max(1, fallback))] };
  const active = months.filter((n) => n > 0).length;
  const tied = months.flatMap((n, i) => (n === top ? [i + 1] : []));
  const all = active >= 2 && tied.length === active;
  if (all || tied.length >= 4) return { kind: 'steady', each: top, months: tied, all };
  return { kind: 'peak', months: tied };
}

/** Whether month `m` (1–12) is drawn as a busiest month. */
export const isBusiest = (b: Busiest, m: number) => b.kind === 'peak' && b.months.includes(m);

/** The latest busiest month (momentum's peak), steady years too: the latest month at the top count. */
export function latestBusiest(months: readonly number[], fallback: number): number {
  const b = busiestOf(months, fallback);
  return b.months[b.months.length - 1]!;
}

/** "March", "March and October", "March, June and October". */
export function listMonths(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

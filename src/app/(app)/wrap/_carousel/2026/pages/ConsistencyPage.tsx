import { WRAP_COPY } from '@/lib/copy/wrap';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { formatCount, monthName } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { consistencyFrame } from '../../../_scenes/2026/consistency/consistencyFrame';
import { listMonths, type Busiest } from '../../../_scenes/2026/consistency/busiest';
import { MonthCalendar } from '../../../_scenes/2026/consistency/MonthCalendar';
import type { PageProps } from '../../types';
import type { ConsistencyPageView } from '../pageViews';
import { riseStyle } from '../pageMotion';
import styles from './ConsistencyPage.module.css';

/**
 * Page 4, consistency (CarouselV2): the active months, then the year as the
 * letter's consistency scene draws it, bars a month, the busiest in gold;
 * or, in a year of four active months or fewer (`rules.month_view`), the
 * calendar with each session's date inked. V3's momentum line is not drawn.
 */
/** The post's line: the busiest month, every tied one, or a steady pace. */
function busiestPost(b: Busiest, first: string): string {
  if (b.kind === 'steady')
    return b.all ? C.steadyPace(b.each, first) : C.steadyMonths(b.each, b.months.length, first);
  const names = listMonths(b.months.map((m) => monthName(m)));
  return b.months.length === 1 ? C.busiest(names, first) : C.busiestMonths(names, first);
}

export function ConsistencyPage({ view, m, ctx }: PageProps<ConsistencyPageView>) {
  const bars = consistencyFrame(1, view).bars;
  const chart = C.monthsChart(
    ctx.first,
    view.months.map((n, i) => WRAP_COPY.monthPart(monthName(i + 1), n)).join(', '),
  );
  return (
    <>
      <div className={cx(wrap.mono, styles.kicker)}>{WRAP_COPY.consistencyKicker}</div>
      <div className={styles.top} style={riseStyle(m.e1)}>
        <div className={cx(wrap.disp, styles.count)}>{formatCount(view.activeMonths)}</div>
        <p className={cx(wrap.head, styles.showed)}>{C.showedUp(view.activeMonths, ctx.first)}</p>
      </div>
      {view.calendar ? (
        <MonthCalendar
          months={view.calendar}
          busiest={view.busiest.kind === 'peak' ? view.busiest.months : []}
          ink={m.e2.opacity}
          className={styles.calendar}
          alignTop
          chartLabel={(parts) => C.calendarChart(ctx.first, parts)}
        />
      ) : (
        <div className={styles.bars} role="img" aria-label={chart}>
          {bars.map((b, i) => (
            <div key={i} className={styles.col}>
              <div className={styles.well}>
                <div
                  className={styles.bar}
                  data-empty={b.empty || undefined}
                  data-busiest={b.busiest || undefined}
                  data-steady={b.steady || undefined}
                  style={{
                    height: b.empty ? undefined : `${(b.height * 100).toFixed(1)}%`,
                    transform: `scaleY(${m.e2.opacity.toFixed(3)})`,
                  }}
                />
              </div>
              <span className={cx(wrap.mono, styles.month)} aria-hidden>
                {monthName(i + 1, 'narrow')}
              </span>
            </div>
          ))}
        </div>
      )}
      <p className={cx(wrap.ital, styles.busiest)} style={riseStyle(m.e3)}>
        {busiestPost(view.busiest, ctx.first)}
      </p>
    </>
  );
}

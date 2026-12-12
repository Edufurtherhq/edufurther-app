import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount, monthName } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import { StampBlock } from '../stamp/StampBlock';
import {
  consistencyFrame,
  type CalendarMonth,
  type ConsistencyFrame,
  type ConsistencyView,
} from './consistencyFrame';
import styles from './ConsistencyScene.module.css';

/** The first stamp's sunrise (LetterV2 "First Light"): rays, a half sun, its horizon. */
const RAYS = [
  'M40,150 L16,150',
  'M43.8,130.9 L21.6,121.7',
  'M54.6,114.6 L37.7,97.7',
  'M70.9,103.8 L61.7,81.6',
  'M90,100 L90,76',
  'M109.1,103.8 L118.3,81.6',
  'M125.4,114.6 L142.3,97.7',
  'M136.2,130.9 L158.4,121.7',
  'M140,150 L164,150',
];
export function SunriseArt() {
  return (
    <g className={styles.sunrise}>
      <rect x="7" y="7" width="166" height="206" rx="2" className={styles.frameLine} />
      {RAYS.map((d) => (
        <path key={d} d={d} className={styles.ray} />
      ))}
      <path d="M50,150 A40,40 0 0 1 130,150 Z" className={styles.sun} />
      <path d="M22,150 L158,150" className={styles.horizon} />
      <path d="M44,164 L136,164 M62,176 L118,176" className={styles.water} />
    </g>
  );
}

/**
 * Scene 6, monthly consistency (LetterV2.dc.html): the months count up, the
 * bars grow, the busiest month turns gold, the busiest stretch glows, then
 * stamp 2 drops. Every number is the letter's own.
 */
export function ConsistencyScene({ t, reduced, view }: SceneProps<ConsistencyView>) {
  const f = consistencyFrame(reduced ? 1 : t, view);
  const busiest = monthName(view.busiestMonth);
  const caption = C.busiestMonth(busiest);
  const chartLabel = C.monthsChart(
    view.months.map((n, i) => C.monthPart(monthName(i + 1), n)).join(', '),
  );
  const said = C.consistencySaid(view.activeMonths, busiest);

  return (
    <div className={styles.scene}>
      <p className="sr-only">{said}</p>
      <div className={cx(wrap.mono, styles.kicker)}>{C.consistencyKicker}</div>
      <div
        className={styles.top}
        style={{ opacity: f.topOpacity, transform: `translateY(${f.topY.toFixed(1)}px)` }}
      >
        <div className={cx(wrap.disp, styles.count)} aria-hidden>
          {formatCount(f.count)}
        </div>
        <div className={cx(wrap.head, styles.showed)} aria-hidden>
          {C.showedUp(view.activeMonths)}
        </div>
      </div>

      <div className={styles.chart} style={{ transform: `translateY(${f.chartY.toFixed(1)}px)` }}>
        {view.calendar ? (
          <Calendar months={view.calendar} busiest={view.busiestMonth} f={f} reduced={reduced} />
        ) : (
          <div className={styles.bars} role="img" aria-label={chartLabel}>
            {f.bars.map((b, i) => (
              <div key={i} className={styles.col}>
                <div className={styles.well}>
                  <div
                    className={cx(styles.bar, b.pulse && wrap.pulse)}
                    data-empty={b.empty || undefined}
                    data-busiest={b.busiest || undefined}
                    style={{
                      height: b.empty ? undefined : `${(b.height * 100).toFixed(1)}%`,
                      transform: b.empty ? undefined : `scaleY(${b.grow.toFixed(3)})`,
                    }}
                  >
                    {b.glow > 0 && <span className={styles.glow} style={{ opacity: b.glow }} />}
                  </div>
                </div>
                <span className={cx(wrap.mono, styles.month)} aria-hidden>
                  {monthName(i + 1, 'narrow')}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className={styles.lines}>
          <div
            className={cx(wrap.head, styles.caption)}
            style={{ opacity: f.captionOpacity }}
            aria-hidden
          >
            {typed(caption, f.caption)}
            {f.caret && !reduced && <span className={wrap.caret} aria-hidden />}
          </div>
          <div
            className={cx(wrap.head, styles.line)}
            style={{ opacity: f.lineOpacity, transform: `translateY(${f.lineY.toFixed(1)}px)` }}
          >
            {C.stretch[view.stretch]}
            {C.earned}
            <span className={cx(wrap.ital, styles.something)}>{C.something}</span>
          </div>
        </div>

        {view.stamp && (
          <StampBlock
            stamp={view.stamp}
            label={f.label}
            drop={f.drop}
            cap1={f.cap1}
            cap2={f.cap2}
            face="blue"
            nameSize={26}
            art={<SunriseArt />}
          />
        )}
      </div>
    </div>
  );
}

/**
 * v2 `month_view` 'calendar' (four active months or fewer): a small Monday-first
 * calendar per month, the session dates inked one by one in the bars' time.
 * No design yet (check with the designer). The dates are read out as a list.
 */
function Calendar({
  months,
  busiest,
  f,
  reduced,
}: {
  months: CalendarMonth[];
  busiest: number;
  f: ConsistencyFrame;
  reduced: boolean;
}) {
  const total = months.reduce((n, m) => n + m.inked.length, 0);
  const label = C.calendarChart(
    months
      .map((m) => C.calendarMonth(monthName(m.month), m.inked.map(String).join(', ')))
      .join('. '),
  );
  // Where each month's first inked date falls in the calendar-wide order.
  const offsets = months.map((_, i) => months.slice(0, i).reduce((n, m) => n + m.inked.length, 0));
  return (
    <div className={styles.calendar} role="img" aria-label={label}>
      {months.map((m, mi) => (
        <div key={m.month} className={styles.cal}>
          <span
            className={cx(wrap.mono, styles.calMonth)}
            data-busiest={m.month === busiest || undefined}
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
              const p = reduced ? 1 : Math.min(1, Math.max(0, f.ink * total - k));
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

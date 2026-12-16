import type { CSSProperties } from 'react';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { formatCount, monthName } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import { StampBlock } from '../stamp/StampBlock';
import { listMonths, type Busiest } from './busiest';
import { consistencyFrame, type ConsistencyView } from './consistencyFrame';

/** The caption: the busiest month, every tied one, or a steady pace. */
export function busiestLine(b: Busiest): string {
  if (b.kind === 'steady')
    return b.all ? C.steadyPace(b.each) : C.steadyMonths(b.each, b.months.length);
  const names = listMonths(b.months.map((m) => monthName(m)));
  return b.months.length === 1 ? C.busiestMonth(names) : C.busiestMonths(names);
}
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
  const caption = busiestLine(view.busiest);
  const chartLabel = C.monthsChart(
    view.months.map((n, i) => C.monthPart(monthName(i + 1), n)).join(', '),
  );
  const said = C.consistencySaid(view.activeMonths, caption);

  return (
    <div className={styles.scene}>
      <p className="sr-only">{said}</p>
      <div className={cx(wrap.mono, styles.kicker)}>{C.consistencyKicker}</div>
      <div
        className={styles.top}
        // As variables, not inline opacity: Wide keeps the count (topIn) where
        // the phone fades it for the rising chart.
        style={
          {
            '--top-in': f.topIn,
            '--top-opacity': f.topOpacity,
            '--top-y': `${f.topY.toFixed(1)}px`,
          } as CSSProperties
        }
      >
        <div className={cx(wrap.disp, styles.count)} aria-hidden>
          {formatCount(f.count)}
        </div>
        <div className={cx(wrap.head, styles.showed)} aria-hidden>
          {C.showedUp(view.activeMonths)}
        </div>
      </div>

      <div className={styles.chart} style={{ transform: `translateY(${f.chartY.toFixed(1)}px)` }}>
        <div className={styles.bars} role="img" aria-label={chartLabel}>
          {f.bars.map((b, i) => (
            <div key={i} className={styles.col}>
              <div className={styles.well}>
                <div
                  className={cx(styles.bar, b.pulse && wrap.pulse)}
                  data-empty={b.empty || undefined}
                  data-busiest={b.busiest || undefined}
                  data-steady={b.steady || undefined}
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

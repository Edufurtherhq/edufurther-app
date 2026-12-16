import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { monthName } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { typed } from '../../../_engine/timeline';
import type { SceneProps } from '../../../_engine/types';
import cs from '../consistency/ConsistencyScene.module.css';
import { StampBlock } from '../stamp/StampBlock';
import { labelTop, momentumFrame, type MomentumView } from './momentumFrame';
import styles from './MomentumScene.module.css';

/** Stamp 2 for a rising year (LetterV3 "Momentum Maker"): three bars climbing, an arrow up. */
function RisingArt() {
  return (
    <g>
      <rect x="7" y="7" width="166" height="206" rx="2" className={cs.frameLine} />
      <path d="M22,164 L158,164" className={styles.base} />
      <rect x="46" y="138" width="22" height="26" rx="4" className={styles.block} />
      <rect x="80" y="114" width="22" height="50" rx="4" className={styles.block} />
      <rect x="114" y="78" width="22" height="86" rx="4" className={styles.block} />
      <path d="M34,140 C70,132 100,108 136,70" className={styles.arrow} />
      <path d="M120,66 L140,64 L136,84" className={styles.arrow} />
      <path d="M30,178 L60,178 M120,178 L150,178" className={cs.water} />
    </g>
  );
}

/**
 * Scene 6 for the light tier, your momentum (LetterV3.dc.html): "Your busiest
 * month was {Month}.", a line through the months mentored in with the busiest
 * gold, then stamp 2. Active letters get consistency instead (the backend
 * sends one or the other).
 */
export function MomentumScene({ t, reduced, view }: SceneProps<MomentumView>) {
  const f = momentumFrame(reduced ? 1 : t, view);
  // The design types each month in full; past four, short names keep it to two lines.
  const style = view.nodes.length > 4 ? 'short' : 'long';
  const caption = view.nodes.map((n) => `${monthName(n.month, style)}.`).join(' ');
  const chartLabel = C.monthsChart(
    view.nodes.map((n) => C.monthPart(monthName(n.month), n.count)).join(', '),
  );

  return (
    <div className={cs.scene}>
      <div className={cx(wrap.mono, cs.kicker)}>{C.momentumKicker}</div>
      <div
        className={styles.top}
        style={{ opacity: f.topOpacity, transform: `translateY(${f.topY.toFixed(1)}px)` }}
      >
        <div className={cx(wrap.head, styles.lead)} style={{ opacity: f.lead }}>
          {view.steady ? C.steadyLead : C.busiestWas}
        </div>
        <div
          className={cx(wrap.disp, styles.month)}
          style={{ opacity: f.month, transform: `translateY(${f.monthY.toFixed(1)}px)` }}
        >
          {view.steady ? C.steadyEach(view.steady.each) : `${monthName(view.busiestMonth)}.`}
        </div>
        <svg width="250" height="14" viewBox="0 0 250 14" className={styles.underline} aria-hidden>
          <path
            d="M3,9 C60,2 140,13 247,4"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={f.underline.toFixed(3)}
          />
        </svg>
        <div className={styles.sub} style={{ opacity: f.sub }}>
          {view.steady
            ? view.steady.all
              ? C.momentumSub.steady
              : C.momentumSub.steadyMonths(view.steady.months)
            : view.late && view.finishedStronger
              ? C.momentumSub.stronger
              : view.busiestCount > 0 && C.momentumSub.other(view.busiestCount)}
        </div>
      </div>

      <div className={cs.chart} style={{ transform: `translateY(${f.chartY.toFixed(1)}px)` }}>
        <div className={styles.plot} role="img" aria-label={chartLabel}>
          <svg
            width="342"
            height="176"
            viewBox="0 0 342 176"
            className={styles.lineSvg}
            aria-hidden
          >
            <path
              d={view.path}
              className={styles.rise}
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={f.path.toFixed(3)}
            />
            {view.arrow && (
              <g
                style={{ opacity: f.arrow }}
                transform={`translate(${view.arrow.dx.toFixed(1)} 0)`}
              >
                <path d="M296,40 L330,14" className={styles.onward} />
                <path d="M318,10 L332,12 L328,26" className={styles.head} />
              </g>
            )}
          </svg>
          {view.nodes.map((n, i) => {
            const nf = f.nodes[i]!;
            return (
              <div key={n.month} aria-hidden>
                <div
                  className={cx(styles.node, nf.pulse && wrap.pulse)}
                  data-last={n.busiest || undefined}
                  style={{
                    left: n.x,
                    top: n.y,
                    width: n.d,
                    height: n.d,
                    marginLeft: -n.d / 2,
                    marginTop: -n.d / 2,
                    transform: `scale(${nf.scale.toFixed(3)})`,
                  }}
                >
                  {nf.glow > 0 && <span className={styles.glow} style={{ opacity: nf.glow }} />}
                  {n.busiest && (
                    <span className={styles.star} style={{ opacity: nf.starOpacity }}>
                      <Icon name="star" size={26} filled />
                    </span>
                  )}
                </div>
                {n.labelled && (
                  <div
                    className={cx(wrap.mono, styles.nodeLabel)}
                    data-last={n.busiest || undefined}
                    style={{ left: n.x, top: labelTop(n), opacity: nf.labelOpacity }}
                  >
                    {n.busiest
                      ? C.busiestNode(monthName(n.month, 'short'))
                      : monthName(n.month, 'short')}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className={cx(cs.lines, styles.lines)}>
          <div className={cx(wrap.head, cs.caption)} style={{ opacity: f.captionOpacity }}>
            {typed(caption, f.caption)}
            {f.caret && !reduced && <span className={wrap.caret} aria-hidden />}
          </div>
          <div
            className={cx(wrap.head, cs.line)}
            style={{ opacity: f.lineOpacity, transform: `translateY(${f.lineY.toFixed(1)}px)` }}
          >
            {view.steady
              ? C.momentumLine.steady
              : view.late
                ? C.momentumLine.late
                : C.momentumLine.other}
            {C.earned}
            <span className={cx(wrap.ital, cs.something)}>{C.something}</span>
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
            nameSize={22}
            art={<RisingArt />}
          />
        )}
      </div>
    </div>
  );
}

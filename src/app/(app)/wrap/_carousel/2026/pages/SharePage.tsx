import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { formatTenths } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { pie, type PieGeometry } from '../../../_scenes/2026/share/shareFrame';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import type { SharePageView } from '../pageViews';
import styles from './SharePage.module.css';

/** CarouselV2's pie: a 200px box, radius 88, the slice pulled out 12. */
const PIE: PieGeometry = { cx: 100, cy: 100, r: 88, pull: 12 };

/**
 * Page 6, share (CarouselV2): the mentor's share of all mentoring time, the
 * letter's pie with their name on the slice, "1 in every N minutes", and v1's
 * "Top N% of mentors" when the server sends it.
 */
export function SharePage({ view, m, ctx }: PageProps<SharePageView>) {
  const pct = formatTenths(view.pct);
  const p = pie(view.pct, 1, PIE);
  return (
    <>
      <div className={cx(wrap.mono, styles.kicker)}>{C.shareKicker}</div>
      <div className={styles.top} style={riseStyle(m.e1)}>
        <div className={cx(wrap.disp, styles.pct)}>
          {pct}
          <span className={styles.sign}>%</span>
        </div>
        <p className={cx(wrap.head, styles.of)}>{C.shareOf(ctx.first)}</p>
      </div>
      <svg
        role="img"
        aria-label={C.sharePie(pct, ctx.first)}
        width="200"
        height="200"
        viewBox="0 0 200 200"
        className={styles.pie}
        style={riseStyle(m.e2)}
      >
        <path d={p.rest} className={styles.rest} />
        <path d={p.wedge} className={styles.wedge} />
        <text x={p.youX} y={p.youY} textAnchor="middle" className={cx(wrap.ital, styles.name)}>
          {ctx.first}
        </text>
      </svg>
      <div className={styles.means} style={riseStyle(m.e3)}>
        <p className={cx(wrap.head, styles.meansLine)}>
          <mark className={styles.mark}>{C.oneInEvery(view.oneIn)}</mark>
          {C.shareMeansTail}
        </p>
        {view.topPct !== null && (
          <div className={styles.chip}>
            <span className={cx(wrap.mono, styles.chipText)}>{C.topOf(view.topPct)}</span>
          </div>
        )}
      </div>
    </>
  );
}

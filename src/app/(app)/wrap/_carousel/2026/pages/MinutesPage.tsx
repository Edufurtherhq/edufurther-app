import { WRAP_COPY } from '@/lib/copy/wrap';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { formatCount } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import { BLOCK_LIMIT, CARD_LIMIT } from '../../../_scenes/2026/minutes/minutesFrame';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import type { MinutesPageView } from '../pageViews';
import styles from './MinutesPage.module.css';

/**
 * The big figure's size by its length: three characters at 160 (V3's "150"),
 * up to five at 118 (V2's "2,160"), longer at 104 so it stays on the page.
 */
export const minutesSize = (text: string) =>
  text.length <= 3 ? 'lg' : text.length <= 5 ? 'md' : 'sm';

/**
 * Page 2, minutes (CarouselV2/V3): the minutes given, then the same time in
 * the edition's unit. Up to six units are numbered cards (V3), more a grid of
 * blocks (V2), as the letter's minutes scene draws them.
 */
export function MinutesPage({ view, m, ctx }: PageProps<MinutesPageView>) {
  const total = formatCount(view.minutes);
  const u = view.units;
  const cards = u !== null && u.count <= CARD_LIMIT;
  const cells = u ? Math.min(u.count, cards ? CARD_LIMIT : BLOCK_LIMIT) : 0;
  return (
    <>
      <div className={cx(wrap.mono, styles.kicker)}>{WRAP_COPY.minutesKicker}</div>
      <div className={styles.top} data-size={minutesSize(total)} style={riseStyle(m.e1)}>
        <div className={cx(wrap.disp, styles.count)}>{total}</div>
        <p className={cx(wrap.head, styles.given)}>{C.minutesGiven}</p>
      </div>
      {u && (
        <div className={styles.units} data-cards={cards || undefined} style={riseStyle(m.e2)}>
          <div className={cx(wrap.mono, styles.unitsHead)}>{WRAP_COPY.sameTimeIn(u.heading)}</div>
          <div
            className={cards ? styles.cards : styles.blocks}
            style={
              cards ? { gridTemplateColumns: `repeat(${Math.max(3, cells)}, 1fr)` } : undefined
            }
            role="img"
            aria-label={C.unitsChart(formatCount(u.count), u.label)}
          >
            {Array.from({ length: cells }, (_, i) => (
              <div
                key={i}
                className={cards ? styles.card : styles.block}
                data-tone={cards ? i % 3 : i % 2}
                style={{ opacity: m.e2.opacity }}
              >
                {cards && <span className={cx(wrap.disp, styles.cardN)}>{i + 1}</span>}
              </div>
            ))}
          </div>
          {cards ? (
            <p className={cx(wrap.head, styles.own)}>
              {C.unitsOwn(formatCount(u.count), u.label, ctx.first)}
            </p>
          ) : (
            <p className={styles.each}>
              <span className={cx(wrap.disp, styles.eachN)}>{formatCount(u.count)}</span>
              <span className={cx(wrap.head, styles.eachWords)}>
                {C.unitsEach(u.label, formatCount(u.minutes))}
              </span>
            </p>
          )}
        </div>
      )}
    </>
  );
}

import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY } from '@/lib/copy/wrap';
import { WRAP_CAROUSEL_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { formatTenths } from '@/lib/utils/format';
import { wrap } from '@/styles/wrap';
import type { PageProps } from '../../types';
import { riseStyle } from '../pageMotion';
import type { RatingPageView } from '../pageViews';
import styles from './RatingPage.module.css';

/**
 * The quote's size by its length, so a long one stays on the page: 21 as
 * CarouselV2 sets 118 characters, 19 as V3 sets 160, 17 past 220.
 */
export const quoteSize = (text: string) =>
  text.length <= 130 ? 'lg' : text.length <= 220 ? 'md' : 'sm';

/**
 * Page 7, rating (CarouselV2/V3 "In their words"): the average and its stars,
 * then the PM's quote with the byline "A mentee", never a name. No quote
 * picked: the stars alone (backend, 13 Dec). Year-neutral: reviews count
 * from any year (owner, 12 Dec), so nothing here says "this year".
 */
export function RatingPage({ view, m }: PageProps<RatingPageView>) {
  const value = formatTenths(view.value);
  const filled = Math.round(view.value);
  const q = view.quote;
  return (
    <>
      <div className={cx(wrap.mono, styles.kicker)}>{C.ratingKicker}</div>
      <div className={styles.top} style={riseStyle(m.e1)}>
        <span className={cx(wrap.disp, styles.value)}>{value}</span>
        <div className={styles.side}>
          <div
            className={styles.stars}
            role="img"
            aria-label={WRAP_COPY.ratingStars(value, view.count)}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <Icon key={i} name="star" size={26} filled={i < filled} className={styles.star} />
            ))}
          </div>
          <div className={styles.label}>{WRAP_COPY.ratingLabel}</div>
        </div>
      </div>
      {q && (
        <figure className={styles.card} style={riseStyle(m.e2)}>
          <div className={cx(wrap.ital, styles.mark)} aria-hidden>
            “
          </div>
          <blockquote className={cx(wrap.head, styles.text)} data-size={quoteSize(q.text)}>
            {q.text}
          </blockquote>
          <figcaption className={cx(wrap.ital, styles.byline)}>{q.byline}</figcaption>
        </figure>
      )}
    </>
  );
}

'use client';

import type { CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { formatCount } from '@/lib/utils/format';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { px } from '../motion';
import ty from '../type.module.css';
import { QUOTE_MARKS, quoteFit, reducedQuote, voicesFrame, type VoicesView } from './voicesFrame';
import styles from './VoicesScene.module.css';

const STARS = [0, 1, 2, 3, 4];

/**
 * Scene 11, in their words (PlatformWrap.dc.html s8): the average rating
 * with its stars, then up to three mentees' words, one after another, each
 * signed "A mentee". No name, in-app or on the public link. Read as one
 * heading with every quote; the drawn pieces are hidden from screen readers.
 * Reduced motion: the rating at rest, the quotes one at a time through the
 * page's reading time.
 */
export function VoicesScene({ t, reduced, dwell = 0, view }: SceneProps<VoicesView>) {
  const n = view.quotes.length;
  const f = voicesFrame(t, n, reduced ? reducedQuote(dwell, n) : null);
  const rating = view.rating;
  const reviews = rating ? formatCount(rating.count) : '';
  return (
    <div className={cx(ty.root, styles.scene)}>
      <h2 className="sr-only">
        {C.voicesHeading(
          rating && { value: rating.value.toFixed(1), count: reviews, n: rating.count },
          view.quotes,
          view.year,
        )}
      </h2>

      <div className={cx(wrap.mono, ty.mono, styles.kicker)} aria-hidden>
        {C.voicesKicker}
      </div>

      {rating && (
        <div className={styles.rating} aria-hidden>
          <div className={cx(wrap.disp, ty.disp, styles.value)}>
            {(rating.value * f.rating).toFixed(1)}
          </div>
          <div className={styles.side}>
            <div className={styles.stars}>
              {STARS.map((i) => (
                <Icon key={i} name="star" size={32} filled />
              ))}
              <div
                className={styles.starsFill}
                style={{ width: `${((rating.value / 5) * 100 * f.rating).toFixed(1)}%` }}
              >
                {STARS.map((i) => (
                  <Icon key={i} name="star" size={32} filled />
                ))}
              </div>
            </div>
            <div className={styles.count}>{C.voicesReviews(reviews, rating.count)}</div>
          </div>
        </div>
      )}

      {view.quotes.map((text, i) => {
        const m = f.quotes[i]!;
        return (
          <div
            key={i}
            className={styles.quote}
            style={{ opacity: m.opacity, transform: `translateY(${px(m.y)})` }}
            aria-hidden
          >
            <div
              className={cx(wrap.ital, ty.ital, styles.mark)}
              data-mark={QUOTE_MARKS[i % QUOTE_MARKS.length]}
            >
              {C.voicesMark}
            </div>
            <div
              className={cx(wrap.head, ty.head, styles.text)}
              style={{ '--quote-fit': quoteFit(text) } as CSSProperties}
            >
              {text}
            </div>
            <div className={cx(wrap.mono, ty.mono, styles.by)}>{C.voicesBy(view.year)}</div>
          </div>
        );
      })}

      {n > 1 && (
        <div className={styles.pips} aria-hidden>
          {f.quotes.map((m, i) => (
            <span key={i} className={styles.pip} data-active={m.active || undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

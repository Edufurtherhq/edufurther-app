import Link from 'next/link';
import { ButtonLink } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { StarRow } from '@/components/atoms/Star/StarRow';
import { cx } from '@/lib/utils/cx';
import { TIER_CLASS, TIERS, type QualityTier } from './sessionQualityTier';
import styles from './SessionQuality.module.css';

/*
 * The parts only the opened Session-quality panel draws, loaded when it is
 * opened (SessionQuality's lazyPart), not with the dashboard: the page sits at
 * its 350 kB first-load budget.
 */

/** The star row + rating value + a count-free link to the mentor's own Reviews tab. */
export function RatingGroup({
  rating,
  reviewCount,
  profileHref,
  periodPhrase,
}: {
  rating: number;
  reviewCount: number;
  profileHref: string;
  periodPhrase: string;
}) {
  return (
    <div className={styles.ratingGroup}>
      {/* The rating is conveyed by the img label; the count link sits outside it
          so a screen reader reaches it as a real link, not presentational text. */}
      <StarRow
        rating={rating}
        size={16}
        label={`Rated ${rating} out of 5`}
        className={styles.stars}
      />
      <span className={styles.ratingValue} aria-hidden="true">
        {rating.toFixed(1)}
      </span>
      {/* The visible "(N)" is in the accessible name (WCAG 2.5.3 Label-in-Name,
          so "click 14" works), scoped so it never reads as the all-time total. */}
      <Link
        href={`${profileHref}?tab=reviews`}
        prefetch={false}
        className={styles.reviewCountLink}
        aria-label={`See all reviews, ${reviewCount} ${periodPhrase}`}
      >
        ({reviewCount})
      </Link>
    </div>
  );
}

/**
 * The warning block under Needs attention and At risk (the design's `q.low`
 * alert), tinted by tier. The left-waiting copy only holds when a mentee was
 * actually waiting: mentees_left_waiting (backend #466) counts exactly that, so
 * it can be lower than the ring's miss rate; with none, the block names the rate.
 */
export function WarningBlock({
  tier,
  leftWaiting,
  displayRate,
}: {
  tier: Exclude<QualityTier, 'good'>;
  leftWaiting: number;
  displayRate: number;
}) {
  const t = TIER_CLASS[tier];
  return (
    <div className={cx(styles.alert, styles[`ground${t}`], styles[`alertBorder${t}`])}>
      <div className={styles.alertHead}>
        <Icon
          name={TIERS[tier].icon}
          size={20}
          className={cx(styles.tierIcon, styles[`tone${t}`])}
        />
        <div className={styles.alertBody}>
          {leftWaiting > 0 ? (
            <>
              {/* The teaser carries the window qualifier; this sits under the
                  ring's period subline, so it isn't repeated (design). */}
              <p className={styles.bannerTitle}>
                {leftWaiting} {leftWaiting === 1 ? 'mentee was' : 'mentees were'} left waiting
              </p>
              <p className={styles.bannerText}>
                Keep only the hours you can reliably make, and block the days you’ll be away.
              </p>
            </>
          ) : (
            <>
              <p className={styles.bannerTitle}>Your show-up rate is {displayRate}%</p>
              <p className={styles.bannerText}>
                Hold your upcoming booked sessions to bring it back up.
              </p>
            </>
          )}
        </div>
      </div>
      <div className={styles.alertActions}>
        <ButtonLink href="/calendar" variant="secondary-outlined" size="medium">
          Review your hours
        </ButtonLink>
        <ButtonLink href="/bookings?tab=history" variant="text" size="small">
          See missed sessions
        </ButtonLink>
      </div>
    </div>
  );
}

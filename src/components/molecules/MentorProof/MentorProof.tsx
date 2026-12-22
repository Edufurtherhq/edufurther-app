import { Icon } from '@/components/atoms/Icon/Icon';
import { Star, type StarSize } from '@/components/atoms/Star/Star';
import { cx } from '@/lib/utils/cx';
import { formatRating, movedBetween, sessionsLabel } from '@/lib/utils/format';
import styles from './MentorProof.module.css';
import { pluralWord } from '@/lib/copy/common';

/** Sessions up to which a mentor without reviews is "New mentor" (MentorCard.dc.html). */
const NEW_MENTOR_MAX_SESSIONS = 2;

/** What leads a mentor's proof when there is no rating to show. */
export function unratedLead(completedSessions: number): 'New mentor' | 'No reviews yet' {
  return completedSessions <= NEW_MENTOR_MAX_SESSIONS ? 'New mentor' : 'No reviews yet';
}

type MentorRatingProps = {
  rating: number | null;
  reviewCount: number;
  /** `line`: ★ 4.9 (11 reviews); `score`: ★ 4.9, for a dense row (similar mentors). */
  look?: 'line' | 'score';
  size?: StarSize;
  /** The rating as a bare button (Mentor Profile.dc.html `goReviews`: opens Reviews). */
  onClick?: () => void;
  className?: string;
};

/**
 * A mentor's rating: the star, the score and the review count. Renders nothing
 * without reviews: never an empty star rating (product rule), wherever it sits.
 */
export function MentorRating({
  rating,
  reviewCount,
  look = 'line',
  size = 14,
  onClick,
  className,
}: MentorRatingProps) {
  if (reviewCount <= 0 || rating === null) return null;
  const score = look === 'score';
  const body = (
    <>
      <Star size={size} className={styles.star} />
      <strong className={styles.strong}>{formatRating(rating)}</strong>
      {score ? (
        <span className="sr-only"> out of 5</span>
      ) : (
        <span>
          ({reviewCount} {pluralWord(reviewCount, 'review')})
        </span>
      )}
    </>
  );
  const cls = cx(styles.rating, score && styles.score, className);
  return onClick ? (
    <button type="button" className={cx(cls, styles.button)} onClick={onClick}>
      {body}
    </button>
  ) : (
    <span className={cls}>{body}</span>
  );
}

type MentorProofProps = {
  rating: number | null;
  reviewCount: number;
  completedSessions: number;
  originCountry?: string | null;
  studyCountry?: string | null;
};

/**
 * The trust line under a mentor's name. Never shows an empty star rating.
 *   reviews         → ★ 4.9 (11 reviews) · 23 sessions
 *   0–2 sessions    → New mentor · Moved from Nigeria to the United States
 *                     (or · 2 sessions when the move isn't known)   (MentorCard.dc.html)
 *   3+, no reviews  → No reviews yet · 12 sessions        (backend reply #6)
 * The design's award variant ("New mentor · {award}") needs awards on the
 * list API, which it doesn't have.
 */
export function MentorProof({
  rating,
  reviewCount,
  completedSessions,
  originCountry,
  studyCountry,
}: MentorProofProps) {
  if (reviewCount > 0 && rating !== null) {
    return (
      <span className={styles.line}>
        <MentorRating rating={rating} reviewCount={reviewCount} />
        <span>· {sessionsLabel(completedSessions)}</span>
      </span>
    );
  }
  const lead = unratedLead(completedSessions);
  const move = lead === 'New mentor' ? movedBetween(originCountry, studyCountry) : null;
  return (
    <span className={styles.line}>
      {lead === 'New mentor' && <Icon name="new_releases" size={14} className={styles.new} />}
      <span>
        <strong className={styles.strong}>{lead}</strong> ·{' '}
        {move ? `Moved from ${move.from} to ${move.to}` : sessionsLabel(completedSessions)}
      </span>
    </span>
  );
}

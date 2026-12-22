import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Button } from '@/components/atoms/Button/Button';
import { StarRow } from '@/components/atoms/Star/StarRow';
import { Tag } from '@/components/atoms/Tag/Tag';
import { cx } from '@/lib/utils/cx';
import { formatShortDate } from '@/lib/utils/format';
import type { Review } from '@/types/mentor';
import styles from './ReviewItem.module.css';

/** A review not yet posted: what the writer sees before it is saved. */
export type ReviewDraft = Pick<Review, 'author' | 'initials' | 'institution' | 'rating' | 'text'>;

type ReviewItemProps =
  | {
      /** list: an item of the Reviews tab (the default). */
      look?: 'list';
      review: Review;
      /** Guests: three grey lines in place of the text (Mentor Profile.dc.html `redacted`). */
      redacted?: boolean;
      /** The viewer's own review: a "Your review" tag (`r.isMine`). */
      mine?: boolean;
      /** Still editable: "Editable until 4:32 pm" + Edit, under the text (`r.canEdit`). */
      edit?: { until: string; onEdit: () => void };
    }
  | {
      /**
       * preview: the review as it will appear, in ReviewModal.dc.html's done
       * step: framed, 14px stars, no date or tags yet. `institution` is the
       * line under the name (school · session).
       */
      look: 'preview';
      review: ReviewDraft;
      redacted?: never;
      mine?: never;
      edit?: never;
    };

/** Mentor Profile.dc.html: one review in the Reviews tab, or its preview before posting. */
export function ReviewItem(props: ReviewItemProps) {
  const { review: r, redacted = false, mine = false, edit } = props;
  const listed = props.look !== 'preview' ? props.review : null;
  return (
    <article className={cx(styles.item, !listed && styles.preview)}>
      <div className={styles.head}>
        <Avatar size="md" tone="plain" initials={r.initials} alt="" />
        <div className={styles.who}>
          <span className={styles.name}>{r.author}</span>
          {r.institution && <span className={styles.meta}>{r.institution}</span>}
        </div>
        <div className={styles.side}>
          <StarRow rating={r.rating} size={listed ? 12 : 14} label={`Rated ${r.rating} out of 5`} />
          {listed && (
            <time className={styles.meta} dateTime={listed.createdAt}>
              {formatShortDate(listed.createdAt, 'UTC', { year: 'always' })}
            </time>
          )}
        </div>
      </div>
      {listed && (listed.topics.length > 0 || listed.sessionType || mine) && (
        // The design's tag row: what it was about, and "Your review". A
        // migrated review has no topics, so its session type stands in.
        <div className={styles.tags}>
          {listed.topics.length > 0
            ? listed.topics.map((t) => (
                <Tag key={t.slug} tone="neutral">
                  {t.name}
                </Tag>
              ))
            : listed.sessionType && <Tag tone="neutral">{listed.sessionType}</Tag>}
          {mine && <Tag tone="mine">Your review</Tag>}
        </div>
      )}
      {redacted ? (
        <div
          className={styles.redacted}
          role="img"
          aria-label="Review text hidden. Sign up to read it."
        >
          <span className={styles.line} style={{ width: '92%' }} />
          <span className={styles.line} style={{ width: '78%' }} />
          <span className={styles.line} style={{ width: '54%' }} />
        </div>
      ) : (
        <p className={styles.text}>{r.text}</p>
      )}
      {edit && (
        <div className={styles.editRow}>
          <span>Editable until {edit.until}</span>
          <Button variant="text" size="medium" className={styles.editButton} onClick={edit.onEdit}>
            Edit<span className="sr-only"> your review</span>
          </Button>
        </div>
      )}
    </article>
  );
}

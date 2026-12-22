import Link from 'next/link';
import { Icon } from '@/components/atoms/Icon/Icon';
import { MentorProof } from '@/components/molecules/MentorProof/MentorProof';
import { PhotoFrame } from '@/components/molecules/PhotoFrame/PhotoFrame';
import { MentorBookAction, MentorOffer } from '@/components/organisms/MentorCard/MentorOffer';
import type { FeaturedMentor as Featured } from '@/types/mentor';
import styles from './FeaturedMentor.module.css';

type FeaturedMentorProps = {
  mentor: Featured;
  onBook: (mentor: Featured) => void;
  timeZone: string;
  offline?: boolean;
  /** Booking can't start for this viewer: the button says why. */
  bookBlocked?: string | null;
  /** False for a mentor viewer: "View profile" instead of Book (product, 2026-09-29). */
  canBook?: boolean;
};

/**
 * "Featured this week" (Design decisions: Explore, featured mentor). Photo left,
 * details right; stacks on phones. The page hides it while searching and on the
 * no-mentors and error states. Profile links don't prefetch (AppShell PREFETCH note).
 */
export function FeaturedMentor({
  mentor: m,
  onBook,
  timeZone,
  offline,
  bookBlocked = null,
  canBook = true,
}: FeaturedMentorProps) {
  return (
    <section aria-labelledby="featured-name" className={styles.card}>
      <PhotoFrame
        href={m.profileHref}
        className={styles.photo}
        src={m.photoUrl}
        alt=""
        initials={m.initials}
        cover={m.cover}
        focus={m.photoFocus}
        size="lg"
      >
        <span className={styles.tag}>
          <Icon name="star" size={14} filled />
          Featured this week
        </span>
      </PhotoFrame>
      {/* Groups (product, 2026-09-27): who → proof → bio → offer/availability → CTA,
          centred in the 315px card; design request #25. */}
      <div className={styles.body}>
        <div className={styles.who}>
          <h2 className={styles.nameWrap}>
            <span className="sr-only">Featured this week: </span>
            <Link href={m.profileHref} prefetch={false} id="featured-name" className={styles.name}>
              {m.name}
            </Link>
          </h2>
          {(m.degreeLine || m.institution) && (
            <p className={styles.degree}>
              {m.degreeLine}
              {m.degreeLine && m.institution && ' · '}
              {m.institution && <span className={styles.school}>{m.institution}</span>}
            </p>
          )}
        </div>
        <MentorProof
          rating={m.rating}
          reviewCount={m.reviewCount}
          completedSessions={m.completedSessions}
          originCountry={m.originCountry}
          studyCountry={m.studyCountry}
        />
        {m.bio && <p className={styles.bio}>{m.bio}</p>}
        {/* MentorCard's bottom block and action (DRY: one offer line, one Book-or-profile). */}
        <MentorOffer mentor={m} timeZone={timeZone} look="featured" />
        <div className={styles.actions}>
          {/* The backend only features bookable mentors, but caches it for a minute: a
              mentor who just paused gets "View profile", never a Book that opens nothing. */}
          <MentorBookAction
            mentor={m}
            onBook={onBook}
            offline={offline}
            bookBlocked={bookBlocked}
            canBook={canBook}
          />
        </div>
      </div>
    </section>
  );
}

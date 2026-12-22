import Link from 'next/link';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Tag } from '@/components/atoms/Tag/Tag';
import { MentorProof } from '@/components/molecules/MentorProof/MentorProof';
import { PhotoFrame } from '@/components/molecules/PhotoFrame/PhotoFrame';
import type { Mentor, MentorLabel } from '@/types/mentor';
import { cx } from '@/lib/utils/cx';
import { MoreTopics } from './MoreTopics';
import { MentorBookAction, MentorOffer } from './MentorOffer';
import { LABEL_TEXT } from '@/lib/api/data/labels';
import styles from './MentorCard.module.css';

type MentorCardProps = {
  mentor: Mentor;
  onBook: (mentor: Mentor) => void;
  /** Booking needs the network (Design decisions §5). */
  offline?: boolean;
  /** The viewer's zone, for the next-available time. */
  timeZone: string;
  /** Topic tags. Design MentorCard defaults to true; Explore's `cardTopics` default hides them. */
  showTopics?: boolean;
  /**
   * The viewer's own card (a mentor browsing Explore): no Book button — nobody
   * books themselves. Interim until the backend leaves the caller out of /mentors.
   */
  isSelf?: boolean;
  /** Booking can't start for this viewer (e.g. no account yet): the button says why. */
  bookBlocked?: string | null;
  /**
   * False for a viewer who can't book at all (a mentor, product 2026-09-29):
   * "View profile" takes Book's place, so the card keeps its action.
   */
  canBook?: boolean;
  /**
   * `photo` (Explore, the default) or `compact` (MentorCard.dc.html): a 56px
   * round photo beside the name, for suggestion grids such as the profile's
   * "isn't available" page.
   */
  variant?: 'photo' | 'compact';
  /** Topic slugs to show first (MentorCard.dc.html `highlight`: the help areas a mentee picked). */
  highlight?: string[];
  /** Phones: open the page's sheet listing every topic. Without it, "+N" opens the popover. */
  onMoreTopics?: (mentor: Mentor) => void;
  /** The name's heading level, so the card fits the page outline (h2 under a page's h1). */
  headingLevel?: 2 | 3;
  /**
   * What this mentor matches of the mentee's goal (MentorCard.dc.html
   * `showMatch`): a green box of ticked items in place of the topic tags. Never
   * a "% match" figure (project rule: no match score).
   */
  matchTopics?: string[];
};

/** Chips a card shows before "+N" (MentorCard.dc.html `topicsMore=popover`). */
const TOPICS_SHOWN = 3;
/** Matched items shown before "+N more" (MentorCard.dc.html matchTopics.slice(0, 2)). */
const MATCH_SHOWN = 2;

/**
 * MentorCard, `photo` variant (the chosen default) or `compact`. Name and photo
 * link to the profile; the photo link is out of the tab order to avoid a
 * duplicate stop (compact's round photo is not a link, as drawn).
 * Bottom block and action: MentorOffer and MentorBookAction, shared with FeaturedMentor.
 * Prefetch is off on profile links: Mentor Profile is not built yet (AppShell PREFETCH note).
 */
export function MentorCard({
  mentor: m,
  onBook,
  offline,
  timeZone,
  showTopics = true,
  isSelf = false,
  bookBlocked = null,
  canBook = true,
  variant = 'photo',
  highlight = [],
  onMoreTopics,
  headingLevel = 3,
  matchTopics,
}: MentorCardProps) {
  const H = `h${headingLevel}` as const;
  const compact = variant === 'compact';
  const topics = [...m.topics].sort(
    (a, b) => Number(highlight.includes(b.slug)) - Number(highlight.includes(a.slug)),
  );
  const cut = topics.length > TOPICS_SHOWN;
  const degree = [m.degreeLine, m.institution].filter(Boolean);
  return (
    <article
      className={cx(styles.card, compact && styles.compact)}
      aria-labelledby={`mentor-${m.id}`}
    >
      {!compact && (
        <PhotoFrame
          href={m.profileHref}
          className={styles.photo}
          src={m.photoUrl}
          alt=""
          initials={m.initials}
          cover={m.cover}
          focus={m.photoFocus}
          lazy
          scrim
        >
          {m.label && (
            <Tag tone="on-photo" className={styles.label}>
              {LABEL_TEXT[m.label]}
            </Tag>
          )}
        </PhotoFrame>
      )}

      <div className={compact ? styles.compactHead : styles.whoWrap}>
        {compact && (
          <Avatar
            size="xl"
            tone={m.cover}
            initials={m.initials}
            src={m.photoUrl}
            alt=""
            focus={m.photoFocus}
            lazy
          />
        )}
        <div className={styles.who}>
          <div className={styles.nameRow}>
            <H className={styles.nameWrap}>
              <Link
                href={m.profileHref}
                prefetch={false}
                id={`mentor-${m.id}`}
                className={styles.name}
              >
                {m.name}
              </Link>
            </H>
            {/* "New mentor" is already the proof line's first words: not twice. */}
            {compact && m.label && m.label !== 'new' && (
              <Tag tone="badge">{LABEL_TEXT[m.label]}</Tag>
            )}
          </div>
          {degree.length > 0 && (
            <p className={styles.degree}>
              {m.degreeLine}
              {m.degreeLine && m.institution && ' · '}
              {m.institution && <span className={styles.school}>{m.institution}</span>}
            </p>
          )}
          <MentorProof
            rating={m.rating}
            reviewCount={m.reviewCount}
            completedSessions={m.completedSessions}
            originCountry={m.originCountry}
            studyCountry={m.studyCountry}
          />
        </div>
      </div>

      {matchTopics && matchTopics.length > 0 ? (
        <div className={styles.match}>
          <ul className={styles.matchList} aria-label="Matches your goal">
            {matchTopics.slice(0, MATCH_SHOWN).map((t) => (
              <li key={t} className={styles.matchItem}>
                <Icon name="check" size={14} className={styles.matchTick} />
                {t}
              </li>
            ))}
            {matchTopics.length > MATCH_SHOWN && (
              <li className={styles.matchMore}>+{matchTopics.length - MATCH_SHOWN} more</li>
            )}
          </ul>
        </div>
      ) : (
        showTopics &&
        topics.length > 0 && (
          <ul className={styles.topics} aria-label="Helps with">
            {(cut ? topics.slice(0, TOPICS_SHOWN) : topics).map((t) => (
              <li key={t.slug}>
                <Tag tone="neutral">{t.label}</Tag>
              </li>
            ))}
            {cut && (
              <MoreTopics
                mentor={{ ...m, topics }}
                hidden={topics.length - TOPICS_SHOWN}
                onOpenSheet={onMoreTopics}
              />
            )}
          </ul>
        )
      )}

      {/* MentorCard.dc.html bottom block: offer line, then availability. */}
      <MentorOffer mentor={m} timeZone={timeZone} className={styles.meta} />

      <MentorBookAction
        mentor={m}
        onBook={onBook}
        offline={offline}
        bookBlocked={bookBlocked}
        canBook={canBook}
        isSelf={isSelf}
        fullWidth
        className={styles.book}
      />
    </article>
  );
}

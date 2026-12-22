import { Button, ButtonLink } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { NOT_TAKING_TITLE } from '@/lib/copy/profile';
import { cx } from '@/lib/utils/cx';
import { formatNextAvailable } from '@/lib/utils/format';
import type { Mentor } from '@/types/mentor';
import styles from './MentorOffer.module.css';

type OfferMentor = Pick<
  Mentor,
  'offer' | 'takingBookings' | 'nextAvailableAt' | 'nextAvailableState'
>;

type MentorOfferProps = {
  mentor: OfferMentor;
  /** The viewer's zone, for the next-available time. */
  timeZone: string;
  /** `featured`: the next time in the card's ink, as Explore's featured card draws it. */
  look?: 'card' | 'featured';
  /** Layout only (margin). */
  className?: string;
};

/**
 * A mentor's bottom block (MentorCard.dc.html): the offer line ("Free mentorship
 * available" while every session is free; paid "from $X" waits for prices), then
 * "Not taking bookings", "Next available: …" or "No open times at the moment"
 * (only when known to be none). Nothing while availability is unknown. Renders
 * nothing at all when it has no line, so it adds no flex gap.
 */
export function MentorOffer({ mentor: m, timeZone, look = 'card', className }: MentorOfferProps) {
  const free = m.offer === 'free';
  const notTaking = m.takingBookings === false;
  if (!free && !notTaking && !m.nextAvailableAt && m.nextAvailableState !== 'none') return null;
  return (
    <div className={cx(styles.meta, className)}>
      {free && (
        <p className={styles.offer}>
          <span className={styles.offerDot} aria-hidden />
          Free mentorship available
        </p>
      )}
      {notTaking ? (
        // MentorCard.dc.html `notTakingLine` (design, 2026-09-29).
        <p className={cx(styles.next, styles.notTaking)}>
          <Icon name="event_busy" size={14} />
          {NOT_TAKING_TITLE}
        </p>
      ) : m.nextAvailableAt ? (
        <p className={styles.next}>
          <Icon name="bolt" size={14} />
          Next available:{' '}
          <strong className={cx(styles.nextTime, look === 'featured' && styles.nextTimeInk)}>
            {formatNextAvailable(m.nextAvailableAt, timeZone)}
          </strong>
        </p>
      ) : m.nextAvailableState === 'none' ? (
        <p className={styles.next}>
          <Icon name="event_busy" size={14} />
          No open times at the moment
        </p>
      ) : null}
    </div>
  );
}

type BookMentor = Pick<
  Mentor,
  'profileHref' | 'name' | 'firstName' | 'takingBookings' | 'nextAvailableAt'
>;

type MentorBookActionProps<M extends BookMentor> = {
  mentor: M;
  onBook: (mentor: M) => void;
  /** Booking needs the network (Design decisions §5). */
  offline?: boolean;
  /** Booking can't start for this viewer (e.g. no account yet): the button says why. */
  bookBlocked?: string | null;
  /** False for a viewer who can't book at all (a mentor, product 2026-09-29). */
  canBook?: boolean;
  /** The viewer's own card: nobody books themselves. */
  isSelf?: boolean;
  fullWidth?: boolean;
  className?: string;
};

/**
 * A mentor's one action: Book, or "View profile" when nobody can book them (a
 * viewer who can't book, their own card, a mentor not taking bookings), never a
 * Book that opens nothing. Without a next time, Book reads "See availability".
 */
export function MentorBookAction<M extends BookMentor>({
  mentor: m,
  onBook,
  offline,
  bookBlocked = null,
  canBook = true,
  isSelf = false,
  fullWidth,
  className,
}: MentorBookActionProps<M>) {
  if (!canBook || isSelf || m.takingBookings === false) {
    return (
      <ButtonLink
        href={m.profileHref}
        prefetch={false}
        fullWidth={fullWidth}
        size="medium"
        variant="secondary-outlined"
        className={className}
        // aria-label, not an sr-only span: Chrome reads that span as a block ("View profile : name").
        aria-label={`View profile: ${m.name}`}
      >
        View profile
      </ButtonLink>
    );
  }
  return (
    <Button
      fullWidth={fullWidth}
      size="medium"
      // Repeated on every card, so outlined (CTA hierarchy).
      variant="secondary-outlined"
      className={className}
      disabled={offline || !!bookBlocked}
      onClick={() => onBook(m)}
    >
      {offline
        ? 'Booking needs a connection'
        : (bookBlocked ??
          (m.nextAvailableAt ? `Book session with ${m.firstName}` : 'See availability'))}
    </Button>
  );
}

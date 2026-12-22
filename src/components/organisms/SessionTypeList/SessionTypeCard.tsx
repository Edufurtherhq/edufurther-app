import type { ReactNode } from 'react';
import { cardClass } from '@/components/atoms/Card/Card';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Tag } from '@/components/atoms/Tag/Tag';
import { BookingModeLabel } from '@/components/molecules/BookingModeLabel/BookingModeLabel';
import type { ProfileSessionType } from '@/types/mentor';
import styles from './SessionTypeCard.module.css';

/** A session card's Book: the profile's live button and the preview's picture of it. */
export const BOOK_SESSION = 'Book session';

/** What the card draws: a saved offering, or a wizard draft not saved yet. */
export type SessionTypeCardData = Pick<
  ProfileSessionType,
  'name' | 'description' | 'category' | 'stage'
> & {
  /** Unknown (null) until a draft's defaults load: no length chip. */
  durationMin: number | null;
  /** Unknown (undefined): no booking-mode label. */
  requiresConfirmation?: boolean;
};

type SessionTypeCardProps = {
  session: SessionTypeCardData;
  /** `li` in the profile's list; `div` on its own (the wizard's preview). */
  as?: 'li' | 'div';
  /** The name's element: a heading in the list, plain text in a preview. */
  nameAs?: 'h3' | 'span';
  /** The card's foot: Book, or the owner's controls. */
  footer?: ReactNode;
  /** The saved offering's id, for the page's scroll-to and tests. */
  sessionTypeId?: string;
};

/**
 * One session-type card as mentees see it (Mentor Profile.dc.html Sessions tab):
 * category and "Free", name, description, then the length, stage and booking
 * mode. The profile's list and the wizard's "How mentees see it" both draw it,
 * so the preview can't drift from the profile.
 */
export function SessionTypeCard({
  session: s,
  as: Root = 'li',
  nameAs: Name = 'h3',
  footer,
  sessionTypeId,
}: SessionTypeCardProps) {
  return (
    <Root
      className={cardClass({ padding: 'none', className: styles.card })}
      data-session-type-id={sessionTypeId}
    >
      <div className={styles.top}>
        {s.category ? <Tag tone="info">{s.category}</Tag> : <span />}
        <span className={styles.price}>Free</span>
      </div>
      <Name className={styles.name}>{s.name}</Name>
      {s.description && <p className={styles.desc}>{s.description}</p>}
      <div className={styles.chips}>
        {s.durationMin !== null && (
          <Tag tone="fact" className={styles.chip}>
            <Icon name="schedule" size={14} />
            {s.durationMin} min
          </Tag>
        )}
        {s.stage && (
          <Tag tone="fact" className={styles.chip}>
            <Icon name="flag" size={14} />
            {s.stage}
          </Tag>
        )}
        {s.requiresConfirmation !== undefined && (
          <BookingModeLabel requiresConfirmation={s.requiresConfirmation} />
        )}
      </div>
      {footer}
    </Root>
  );
}

type SessionTypeCardFootProps = {
  /** The offering's next free time, left of Book. */
  next?: string | null;
  /** A picture of the foot (a preview): drawn, but out of reach of focus and clicks. */
  inert?: boolean;
  children: ReactNode;
};

/** The card's foot: the offering's next free time (left, optional) and Book (right). */
export function SessionTypeCardFoot({ next, inert, children }: SessionTypeCardFootProps) {
  return (
    <div className={styles.foot} inert={inert}>
      {next && <span className={styles.next}>{next}</span>}
      {children}
    </div>
  );
}

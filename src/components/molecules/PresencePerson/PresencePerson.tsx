import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Button } from '@/components/atoms/Button/Button';
import { cx } from '@/lib/utils/cx';
import type { BookingParty } from '@/types/booking';
import styles from './PresencePerson.module.css';

type PresencePersonProps = {
  person: BookingParty;
  /** "You" or their first name. */
  name: string;
  /** "Here now", "Not in the call yet", "Joined", "Didn't join". */
  presence: string;
  /**
   * `here`: in the call right now (green ring with the design's pulse; live
   * presence, backend #394). `joined`: has been in the call (green ring, no
   * pulse: the design's completed ring). `absent`: recorded as not joining (red
   * ring). `away`: grey. `trouble`: the call isn't opening for them (decision
   * 392; Session Join.dc.html `trouble`): the warning ink and ring.
   */
  tone: 'here' | 'joined' | 'absent' | 'away' | 'trouble';
  /** "Message {First}" under the other person (theirs only), opening SendMessage. */
  message?: { label: string; onClick: () => void };
  /** On a tinted ground: the Message button darkens to keep 4.5:1 (Button `onTint`). */
  onTint?: boolean;
  /**
   * `row`: the call's "In this call" list (Session Join.dc.html `callPeople`):
   * a 40px face beside the name and presence, no ring; `here` pulses its dot.
   */
  layout?: 'stack' | 'row';
};

/** Session Join.dc.html: one person in the lobby, with whether they're in the call. */
export function PresencePerson({
  person,
  name,
  presence,
  tone,
  message,
  onTint,
  layout = 'stack',
}: PresencePersonProps) {
  const green = (tone === 'joined' || tone === 'here') && styles.green;
  if (layout === 'row')
    return (
      <div className={cx(styles.row, styles[tone], green)}>
        <Avatar
          size="md"
          initials={person.initials}
          tone={person.deleted ? 'plain' : person.cover}
          src={person.avatarUrl}
          focus={person.avatarFocus}
          alt=""
        />
        <span className={styles.rowText}>
          <span className={styles.name}>{name}</span>
          <span className={styles.presence}>
            <span aria-hidden className={cx(styles.dot, tone === 'here' && styles.liveDot)} />
            {presence}
          </span>
        </span>
      </div>
    );
  return (
    <div className={cx(styles.person, styles[tone], green)}>
      <span className={styles.ring}>
        {tone === 'here' && <span aria-hidden className={styles.pulse} />}
        <Avatar
          size="2xl"
          initials={person.initials}
          tone={person.deleted ? 'plain' : person.cover}
          src={person.avatarUrl}
          focus={person.avatarFocus}
          alt=""
        />
      </span>
      <span className={styles.name}>{name}</span>
      <span className={styles.presence}>
        <span aria-hidden className={styles.dot} />
        {presence}
      </span>
      {message && (
        <Button variant="ghost" size="small" icon="chat" onTint={onTint} onClick={message.onClick}>
          {message.label}
        </Button>
      )}
    </div>
  );
}

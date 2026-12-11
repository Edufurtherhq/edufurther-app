import { Tag, type TagTone } from '@/components/atoms/Tag/Tag';
import { cx } from '@/lib/utils/cx';
import styles from './UpdateRow.module.css';

type UpdateRowProps = {
  /** "Dec 3", already in the viewer's zone. */
  dateLabel: string;
  /** The same instant for <time> (ISO); none when the update has no date. */
  dateTime?: string;
  /** The tag's colour: New, Improved or Fixed (the status pill). */
  tone: TagTone;
  /** "New", "Improved", "Fixed". */
  tagLabel: string;
  title: string;
  summary: string;
  /** Shipped since this person's last visit: tinted, and says "New for you". */
  newForYou?: boolean;
};

/**
 * One changelog entry in What's new's Latest updates (Whats new.dc.html
 * `updates`): the date, the status pill, the title and a line about it. An
 * item of the list the page draws the card around.
 */
export function UpdateRow({
  dateLabel,
  dateTime,
  tone,
  tagLabel,
  title,
  summary,
  newForYou = false,
}: UpdateRowProps) {
  return (
    <li className={cx(styles.row, newForYou && styles.unseen)}>
      {dateTime ? (
        <time className={styles.date} dateTime={dateTime}>
          {dateLabel}
        </time>
      ) : (
        <span className={styles.date}>{dateLabel}</span>
      )}
      <div className={styles.body}>
        <div className={styles.head}>
          <Tag tone={tone}>{tagLabel}</Tag>
          <h3 className={styles.title}>{title}</h3>
          {newForYou && <span className={styles.newForYou}>New for you</span>}
        </div>
        {summary && <p className={styles.summary}>{summary}</p>}
      </div>
    </li>
  );
}

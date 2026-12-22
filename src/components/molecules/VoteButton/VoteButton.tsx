import { cx } from '@/lib/utils/cx';
import { Icon } from '@/components/atoms/Icon/Icon';
import styles from './VoteButton.module.css';
import { plural } from '@/lib/copy/common';

type VoteButtonProps = {
  /** The count, this member's vote included. */
  votes: number;
  voted: boolean;
  /** What is voted for, for the button's name ("Vote for Dark mode. 17 votes"). */
  title: string;
  onToggle: () => void;
  /** md: a list row (56px); lg: a request's own page (64px). */
  size?: 'md' | 'lg';
  /** Votes can't be cast here (outside production, a request not in the staging section). */
  disabled?: boolean;
};

const votesLabel = (n: number) => plural(n, 'vote');

/**
 * Feature requests.dc.html vote button: a toggle (aria-pressed) with the up
 * arrow over the count, blue when this member has voted. Its name says what
 * pressing it does, and the count.
 */
export function VoteButton({
  votes,
  voted,
  title,
  onToggle,
  size = 'md',
  disabled,
}: VoteButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={voted}
      aria-label={`${voted ? 'Remove your vote for' : 'Vote for'} ${title}. ${votesLabel(votes)}`}
      onClick={onToggle}
      disabled={disabled}
      className={cx(styles.vote, styles[size], voted && styles.on)}
    >
      <Icon name="arrow_drop_up" size={size === 'lg' ? 26 : 22} />
      <span className={styles.count}>{votes}</span>
    </button>
  );
}

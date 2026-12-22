import { Icon } from '@/components/atoms/Icon/Icon';
import { cx } from '@/lib/utils/cx';
import styles from './TickRing.module.css';

type TickRingProps = {
  done: boolean;
  /** `sm`: 20px (the credits ladder); `md`: 24px (InviteModal, Mentee Home's profile sheet). */
  size?: 'sm' | 'md';
};

/**
 * A step's tick ring: an outlined circle, solid green with a tick once done.
 * Decorative: the row's own words say whether the step is done.
 */
export function TickRing({ done, size = 'md' }: TickRingProps) {
  return (
    <span aria-hidden className={cx(styles.ring, size === 'sm' && styles.sm, done && styles.done)}>
      {done && <Icon name="check" size={size === 'sm' ? 14 : 16} />}
    </span>
  );
}

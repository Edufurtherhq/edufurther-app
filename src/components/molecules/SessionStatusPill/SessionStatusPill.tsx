import { cx } from '@/lib/utils/cx';
import styles from './SessionStatusPill.module.css';

export type SessionStatusTone = 'blue' | 'green' | 'neutral' | 'red';

type SessionStatusPillProps = {
  tone: SessionStatusTone;
  /** "Upcoming", "Starting soon", "Live now". */
  label: string;
  /** The pulsing dot: the call is running now. */
  live?: boolean;
  /**
   * On a ground of its own tone: a white pill, the tone's ink ("Now on Google
   * Meet" on the green lobby, decision 392), as Button's `onTint`.
   */
  onTint?: boolean;
};

/** Session Join.dc.html: the uppercase status pill over the session's title. */
export function SessionStatusPill({ tone, label, live, onTint }: SessionStatusPillProps) {
  return (
    <span className={cx(styles.pill, styles[tone], onTint && styles.onTint)}>
      {live && <span aria-hidden className={styles.dot} />}
      {label}
    </span>
  );
}

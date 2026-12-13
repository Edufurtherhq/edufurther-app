import type { ReactNode } from 'react';
import { cx } from '@/lib/utils/cx';
import styles from './WideBar.module.css';

/**
 * Wide's bottom bar (OptionB.dc.html), shared by the letter and the Platform
 * wrap: the story's own actions bottom left, the Layout switch in the middle,
 * and the right column kept for StoryFrame's page arrows.
 */
export function WideBar({
  start,
  middle,
  className,
}: {
  start?: ReactNode;
  middle?: ReactNode;
  /** The story's own styling of what it puts in the bar. */
  className?: string;
}) {
  return (
    <div className={cx(styles.bar, className)}>
      {start && <div className={styles.start}>{start}</div>}
      {middle && <div className={styles.middle}>{middle}</div>}
    </div>
  );
}

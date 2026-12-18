import type { ReactNode } from 'react';
import { adminTable as t } from './AdminTable';
import styles from './DrawerHeader.module.css';

/**
 * An admin drawer's header (Admin.dc.html mentor drawer): an optional lead
 * (a face), the title, then a wrapping row of meta (status, email or ID),
 * then any lines under it. Mentors and Sessions.
 */
export function DrawerHeader({
  lead,
  title,
  muted = false,
  meta,
  children,
}: {
  lead?: ReactNode;
  title: string;
  /** The title stands in for something gone (a deleted session type). */
  muted?: boolean;
  meta: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={styles.header}>
      {lead}
      <div className={styles.text}>
        <h2 className={styles.name}>
          {/* On a span, so the shared muted look isn't a contest with the heading's weight. */}
          {muted ? <span className={t.removed}>{title}</span> : title}
        </h2>
        <div className={styles.meta}>{meta}</div>
        {children}
      </div>
    </div>
  );
}

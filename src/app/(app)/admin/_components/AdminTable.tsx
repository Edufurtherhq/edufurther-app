import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import styles from './AdminTable.module.css';

/** The admin list table's look (Mentors, Thank-you videos): one stylesheet for every admin table. */
export { styles as adminTable };

/**
 * Loading: the table card with 5 skeleton rows (Admin.dc.html `listLoading`,
 * Admin Thank-you videos.dc.html `listLoading`). Not a status region: it
 * mounts already holding its words, which a screen reader may skip; they are
 * read in place instead.
 */
export function AdminTableSkeleton({ label }: { label: string }) {
  return (
    <div className={styles.card} aria-busy="true">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className={styles.skelRow}>
          <Skeleton width="32px" height="32px" radius="full" />
          <span className={styles.skelText}>
            <Skeleton width="40%" height="12px" />
            <Skeleton width="24%" height="10px" />
          </span>
        </div>
      ))}
    </div>
  );
}

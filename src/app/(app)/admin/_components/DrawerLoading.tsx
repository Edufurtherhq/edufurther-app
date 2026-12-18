import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import styles from './DrawerLoading.module.css';

/**
 * An admin drawer's body while its detail loads: placeholders roughly the
 * size of what comes (Mentors, Sessions). Its words are read in place. A
 * failed read is `LoadError compact` (molecules/StateCard).
 */
export function DrawerLoading({ label, heights }: { label: string; heights: string[] }) {
  return (
    <div className={styles.loading} aria-busy="true">
      <span className="sr-only">{label}</span>
      {heights.map((h, i) => (
        <Skeleton key={i} height={h} />
      ))}
    </div>
  );
}

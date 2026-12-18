import { Button } from '@/components/atoms/Button/Button';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import styles from './DrawerStates.module.css';

/**
 * An admin drawer's body while its detail loads: placeholders roughly the
 * size of what comes (Mentors, Sessions). Its words are read in place.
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

/** An admin drawer whose detail failed to load: what happened, and Try again. */
export function DrawerError({
  title,
  body,
  retryLabel,
  onRetry,
}: {
  title: string;
  body: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className={styles.failed} role="alert">
      <p className={styles.title}>{title}</p>
      <p className={styles.body}>{body}</p>
      <Button variant="secondary-outlined" size="medium" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}

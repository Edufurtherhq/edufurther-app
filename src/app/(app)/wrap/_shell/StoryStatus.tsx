'use client';

import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import styles from './StoryStatus.module.css';
import { LoadError } from '@/components/molecules/StateCard/StateCard';

export type StoryStatusProps = {
  /** Close's name (each story words its own). */
  closeLabel: string;
  onClose: () => void;
  /** Absent: still loading, with this line. */
  loading: string;
  /** Given: the story failed to load; the reason and Try again. */
  error?: { message: string; retry: () => void; retryLabel: string };
};

/**
 * A wrap story while it loads, or when it couldn't (PRD 32 draws neither):
 * a white card where the story will stand, Close always there. Its wrapper
 * (LetterStatus's dialog over Home, the Platform wrap's page) places it.
 */
export function StoryStatus({ closeLabel, onClose, loading, error }: StoryStatusProps) {
  return (
    <>
      <IconButton icon="close" aria-label={closeLabel} className={styles.close} onClick={onClose} />
      {error ? (
        <div className={styles.body}>
          <LoadError
            compact
            title={error.message}
            retryLabel={error.retryLabel}
            onRetry={error.retry}
          />
        </div>
      ) : (
        <div className={styles.body}>
          <Spinner />
          <p className={styles.message}>{loading}</p>
        </div>
      )}
    </>
  );
}

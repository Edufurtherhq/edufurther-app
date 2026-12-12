'use client';

import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/atoms/Button/Button';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { useFocusTrap } from '@/lib/utils/useFocusTrap';
import styles from './LetterStatus.module.css';

type LetterStatusProps = {
  year: number;
  onClose: () => void;
  /** Absent: still loading. Given: the letter failed to load. */
  error?: { message: string; retry: () => void };
};

/**
 * The letter while it loads, or when it couldn't (PRD 32 has no drawn state
 * for either): the same dimmed dialog over Home, with the letter.s own
 * ground, so opening it never flashes the page, and Close always works.
 */
export function LetterStatus({ year, onClose, error }: LetterStatusProps) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, onClose);
  return createPortal(
    <div className={styles.root}>
      <div className={styles.overlay} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={C.dialog(year)}
        aria-busy={!error || undefined}
        tabIndex={-1}
        className={styles.card}
      >
        <IconButton icon="close" aria-label={C.close} className={styles.close} onClick={onClose} />
        {error ? (
          <div className={styles.body} role="alert">
            <p className={styles.message}>{error.message}</p>
            <Button variant="secondary-outlined" onClick={error.retry}>
              {C.retry}
            </Button>
          </div>
        ) : (
          <div className={styles.body}>
            <Spinner />
            <p className={styles.message}>{C.loading}</p>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

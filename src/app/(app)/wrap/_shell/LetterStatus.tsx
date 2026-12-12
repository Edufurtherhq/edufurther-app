'use client';

import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { useFocusTrap } from '@/lib/utils/useFocusTrap';
import { StoryStatus } from './StoryStatus';
import styles from './StoryStatus.module.css';

type LetterStatusProps = {
  year: number;
  onClose: () => void;
  /** Absent: still loading. Given: the letter failed to load. */
  error?: { message: string; retry: () => void };
};

/**
 * The letter while it loads, or when it couldn't (PRD 32 has no drawn state
 * for either): the same dimmed dialog over Home, with the letter's own
 * ground, so opening it never flashes the page, and Close always works (the
 * card itself is StoryStatus, shared with the Platform wrap's page).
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
        <StoryStatus
          closeLabel={C.close}
          onClose={onClose}
          loading={C.loading}
          error={error && { ...error, retryLabel: C.retry }}
        />
      </div>
    </div>,
    document.body,
  );
}

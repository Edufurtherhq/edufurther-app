import type { ReactNode, Ref } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { EmptyState, type Illustration } from '@/components/molecules/EmptyState/EmptyState';
import { cx } from '@/lib/utils/cx';
import styles from './StateCard.module.css';

type StateCardProps = {
  illustration: Illustration;
  title: string;
  /** The line under the title; a compact one-line failure has none. */
  body?: ReactNode;
  /** 1 when it is the whole page (an email that failed to load). */
  headingLevel?: 1 | 2 | 3;
  /** In its own card, where the list was. */
  framed?: boolean;
  /** The card's corners: Admin.dc.html `xl` (10px), Help.dc.html `2xl` (16px). */
  radius?: 'xl' | '2xl';
  /** Buttons under the state, in a row that wraps. */
  actions?: ReactNode;
  /**
   * Inside a drawer (admin Mentors, Sessions): no illustration, a bold line,
   * the body and the buttons, left-aligned and announced, since it replaces
   * a loading body the person is already looking at.
   */
  compact?: boolean;
  /**
   * Said as it appears (`role="alert"`), the name Notice uses: a failed read
   * that replaces what the person was waiting for (Explore's matches). Defaults
   * to `compact`; false when a live region on the page already says it.
   */
  live?: boolean;
  /** On a tinted ground (the file viewer): the body line darkens for contrast, as EmptyState's. */
  onTint?: boolean;
};

/**
 * A list's empty, no-result or failed state: the EmptyState, then its buttons
 * (Admin.dc.html `listError`, Help.dc.html's error, empty and no-result cards).
 */
export function StateCard({
  illustration,
  title,
  body,
  headingLevel = 3,
  framed = false,
  radius = 'xl',
  actions,
  compact = false,
  live = compact,
  onTint = false,
}: StateCardProps) {
  const role = live ? 'alert' : undefined;
  if (compact)
    return (
      <div className={styles.compact} role={role}>
        <p className={styles.compactTitle}>{title}</p>
        {body && <p className={styles.compactBody}>{body}</p>}
        {actions && <div className={styles.compactActions}>{actions}</div>}
      </div>
    );
  return (
    <div
      role={role}
      className={cx(
        styles.state,
        framed && styles.framed,
        framed && (radius === '2xl' ? styles.xxl : styles.xl),
      )}
    >
      <EmptyState
        illustration={illustration}
        size={120}
        headingLevel={headingLevel}
        title={title}
        description={body}
        onTint={onTint}
      />
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}

type LoadErrorProps = Omit<StateCardProps, 'illustration' | 'actions'> & {
  retryLabel: string;
  onRetry: () => void;
  /** The retry is on its way: Try again shows busy. */
  retrying?: boolean;
  /** Try again's button, for a screen that moves focus to it (Calendar's partial failure). */
  retryRef?: Ref<HTMLButtonElement>;
  /** A second way on beside Try again (Help: Message the team). */
  extra?: ReactNode;
  /** Admin.dc.html draws `forms`; Admin Emails.dc.html and Help.dc.html `inbox`. */
  illustration?: Illustration;
};

/** A read that failed, with Try again. One for every screen: admin lists, Help, Explore, Settings. */
export function LoadError({
  retryLabel,
  onRetry,
  retrying = false,
  retryRef,
  extra,
  illustration = 'forms',
  ...card
}: LoadErrorProps) {
  return (
    <StateCard
      {...card}
      illustration={illustration}
      actions={
        <>
          <Button
            ref={retryRef}
            size="medium"
            variant="secondary-outlined"
            busy={retrying}
            onClick={onRetry}
          >
            {retryLabel}
          </Button>
          {extra}
        </>
      }
    />
  );
}

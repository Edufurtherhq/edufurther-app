import type { Ref } from 'react';
import Link from 'next/link';
import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { CALL_COPY } from '@/lib/copy/session';
import type { CallMessageView } from './callModel';
import styles from './CallScreen.module.css';

type Props = { view: CallMessageView; onRetry: () => void };

/**
 * Our message over the call area (Session Join.dc.html `showCallMsg`): a
 * spinner or the icon disc, the title and the line under it. A failure is an
 * alert; starting and permission are said by the page's LiveRegion.
 * `inlineActions`: its buttons inside it (desktop); phones put them under the
 * call. `headingRef`: where focus goes after Try again or Rejoin.
 */
export function CallMessage({
  view,
  onRetry,
  inlineActions,
  headingRef,
}: Props & { inlineActions: boolean; headingRef?: Ref<HTMLHeadingElement> }) {
  return (
    <div className={styles.message} role={view.role}>
      {view.spinner && <Spinner size={40} />}
      {view.icon && (
        <span className={styles.messageIcon} aria-hidden>
          <Icon name={view.icon} size={32} />
        </span>
      )}
      <div className={styles.messageText}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.messageTitle}>
          {view.title}
        </h2>
        {view.body && <span className={styles.messageBody}>{view.body}</span>}
      </div>
      {inlineActions && <CallMessageActions view={view} onRetry={onRetry} />}
    </div>
  );
}

/** Try again, or the way back to the session. */
export function CallMessageActions({ view, onRetry }: Props) {
  if (!view.retry && !view.back) return null;
  return (
    <div className={styles.messageActions}>
      {view.retry && (
        <Button size="large" onClick={onRetry}>
          {CALL_COPY.tryAgain}
        </Button>
      )}
      {view.back && (
        <Link href={view.back.href} prefetch={false} className={styles.messageLink}>
          {view.back.label}
        </Link>
      )}
    </div>
  );
}

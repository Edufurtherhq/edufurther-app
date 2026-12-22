import { Button, ButtonLink } from '@/components/atoms/Button/Button';
import { EmptyState } from '@/components/molecules/EmptyState/EmptyState';
import { SupportLine } from '@/components/molecules/SupportLine/SupportLine';
import { SUPPORT_FOOTER_COPY } from '@/lib/copy/session';
import { supportMailto } from '@/lib/utils/mailto';
import styles from './SessionJoinScreen.module.css';
import { SERVER_FAILED } from '@/lib/copy/common';

/** "Having a problem? Contact support": the card's last row, on the session and on a failed load. */
export function SupportRow({ href }: { href: string }) {
  return (
    <div className={styles.support}>
      <SupportLine
        lead={SUPPORT_FOOTER_COPY.lead}
        linkLabel={SUPPORT_FOOTER_COPY.link}
        href={href}
      />
    </div>
  );
}

/** Statuses where the session is not this page's to show: an id we may not see, or a bad one. */
export const NOT_FOUND = new Set([403, 404, 422]);

/**
 * A session that didn't load, on the session page and the call page: not
 * one of theirs (a not-found status), or a failed read with Try again. Error
 * before empty: a failed read is never shown as "not found".
 */
export function SessionLoadError({ status, onRetry }: { status?: number; onRetry: () => void }) {
  return (
    <section className={styles.card}>
      <div className={styles.state}>
        {NOT_FOUND.has(status ?? 0) ? (
          <EmptyState
            illustration="calendar-grey"
            // PROVISIONAL copy: undesigned (session-join design request).
            title="This session isn’t available"
            description="It may have been removed, or it isn’t one of yours."
            actions={
              <ButtonLink href="/bookings" prefetch={false} size="large">
                Go to Bookings
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            illustration="calendar-grey"
            title="We couldn’t load this session"
            description={SERVER_FAILED}
            actions={
              <Button size="large" onClick={onRetry}>
                Try again
              </Button>
            }
          />
        )}
      </div>
      <SupportRow href={supportMailto()} />
    </section>
  );
}

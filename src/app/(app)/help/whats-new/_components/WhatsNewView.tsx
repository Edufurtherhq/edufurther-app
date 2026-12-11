import type { ReactNode } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { PageHeader } from '@/components/molecules/PageHeader/PageHeader';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import { RoadmapLane } from '@/components/molecules/RoadmapLane/RoadmapLane';
import { UpdateRow } from '@/components/molecules/UpdateRow/UpdateRow';
import { UPDATES_COPY as C } from '@/lib/copy/helpUpdates';
import { formatShortDate } from '@/lib/utils/format';
import type { WhatsNew } from '@/types/help';
import styles from './WhatsNewView.module.css';

const SKELETON_ROWS = 4;

type WhatsNewViewProps = {
  status: 'loading' | 'error' | 'ready';
  data?: WhatsNew;
  /** Keys of the updates shipped since this person's last visit. */
  newForYou: ReadonlySet<string>;
  /** The viewer's zone, for the dates; this device's when unknown. */
  timeZone?: string;
  onRetry: () => void;
  retrying?: boolean;
  requestsHref: string;
  /** HelpFooter: the other two Help pages and Message the team. Not while loading. */
  footer?: ReactNode;
};

/**
 * /help/whats-new (Whats new.dc.html): Latest updates from the changelog,
 * newest first, then Coming next from the roadmap. Presentational: the screen
 * fetches and decides what is new for this person.
 */
export function WhatsNewView({
  status,
  data,
  newForYou,
  timeZone,
  onRetry,
  retrying = false,
  requestsHref,
  footer,
}: WhatsNewViewProps) {
  const lanes = data?.lanes.filter((l) => l.items.length > 0) ?? [];
  const updates = data?.updates ?? [];
  const empty = status === 'ready' && updates.length === 0 && lanes.length === 0;

  return (
    <div className={styles.page}>
      <PageHeader title={C.title} subtitle={C.subtitle} />

      {status === 'loading' && (
        <div className={styles.list} role="status" aria-busy="true" aria-label={C.loading}>
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <div key={i} className={styles.skeletonRow}>
              <Skeleton width="56px" height="12px" />
              <span className={styles.skeletonText}>
                <Skeleton width="40%" height="12px" />
                <Skeleton width="75%" height="10px" />
              </span>
            </div>
          ))}
        </div>
      )}

      {status === 'error' && (
        <LoadError
          framed
          radius="2xl"
          illustration="inbox"
          headingLevel={2}
          title={C.errorTitle}
          body={C.errorBody}
          retryLabel={C.retry}
          onRetry={onRetry}
          retrying={retrying}
        />
      )}

      {empty && (
        <StateCard
          framed
          radius="2xl"
          illustration="dashboard"
          headingLevel={2}
          title={C.emptyTitle}
          body={C.emptyBody}
        />
      )}

      {status === 'ready' && !empty && (
        <div className={styles.sections}>
          {updates.length > 0 && (
            <section aria-labelledby="whats-new-latest" className={styles.section}>
              <h2 id="whats-new-latest" className={styles.heading}>
                {C.latest}
              </h2>
              <ul className={styles.list}>
                {updates.map((u) => (
                  <UpdateRow
                    key={u.key}
                    dateLabel={u.date ? formatShortDate(u.date, timeZone) : ''}
                    dateTime={u.date ?? undefined}
                    tone={u.tagTone}
                    tagLabel={u.tagLabel}
                    title={u.title}
                    summary={u.summary}
                    newForYou={newForYou.has(u.key)}
                  />
                ))}
              </ul>
            </section>
          )}
          {lanes.length > 0 && (
            <section aria-labelledby="whats-new-coming" className={styles.section}>
              <div className={styles.comingHead}>
                <h2 id="whats-new-coming" className={styles.heading}>
                  {C.coming}
                </h2>
                <p className={styles.comingLine}>
                  {C.comingLine}
                  <Link href={requestsHref} prefetch={false} className={styles.requestsLink}>
                    {C.seeRequests}
                  </Link>
                </p>
              </div>
              <div className={styles.lanes}>
                {lanes.map((l) => (
                  <RoadmapLane key={l.id} label={l.label} tone={l.tone} items={l.items} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {status !== 'loading' && footer}
    </div>
  );
}

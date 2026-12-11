import { Button } from '@/components/atoms/Button/Button';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import { RadioChips } from '@/components/molecules/RadioChips/RadioChips';
import { REQUESTS_COPY as C } from '@/lib/copy/helpRequests';
import type { FeatureRequest, FeatureRequestSort } from '@/types/help';
import { RequestRow } from './RequestRow';
import styles from './FeatureRequests.module.css';

const SORTS: { value: FeatureRequestSort; label: string }[] = [
  { value: 'top', label: C.sorts.top },
  { value: 'new', label: C.sorts.new },
];

const SKELETON_ROWS = 5;

type FeatureRequestsViewProps = {
  /** Error is checked before empty: a failed list never reads as "No requests yet". */
  status: 'loading' | 'error' | 'ready';
  requests?: FeatureRequest[];
  sort: FeatureRequestSort;
  onSort: (sort: FeatureRequestSort) => void;
  /** Keys this member voted for. */
  voted: ReadonlySet<string>;
  onVote: (request: FeatureRequest) => void;
  hrefFor: (key: string) => string;
  onRequest: () => void;
  onRetry: () => void;
  retrying?: boolean;
};

/**
 * Feature requests.dc.html, the list: sort chips (DS Chip, Most votes /
 * Newest), one row per request, and the four states.
 */
export function FeatureRequestsView({
  status,
  requests = [],
  sort,
  onSort,
  voted,
  onVote,
  hrefFor,
  onRequest,
  onRetry,
  retrying,
}: FeatureRequestsViewProps) {
  if (status === 'loading')
    return (
      <div role="status" aria-busy="true" aria-label={C.loading} className={styles.card}>
        {Array.from({ length: SKELETON_ROWS }, (_, i) => (
          <div key={i} className={styles.row}>
            <Skeleton width="56px" height="56px" radius="xl" />
            <span className={styles.skeletonLines}>
              <Skeleton width="50%" height="12px" radius="sm" />
              <Skeleton width="80%" height="10px" radius="sm" />
              <Skeleton width="30%" height="10px" radius="sm" />
            </span>
          </div>
        ))}
      </div>
    );

  if (status === 'error')
    return (
      <LoadError
        framed
        radius="2xl"
        illustration="inbox"
        headingLevel={2}
        title={C.error.title}
        body={C.error.body}
        retryLabel={C.error.retry}
        onRetry={onRetry}
        retrying={retrying}
      />
    );

  return (
    <div className={styles.list}>
      <div className={styles.sortRow}>
        <RadioChips
          label={C.sortLabel}
          options={SORTS}
          value={sort}
          onChange={(v) => onSort(v as FeatureRequestSort)}
          required={false}
        />
        <span className={styles.hint}>{C.hint}</span>
      </div>
      {requests.length > 0 ? (
        <ul className={styles.card}>
          {requests.map((r) => (
            <RequestRow
              key={r.key}
              request={r}
              voted={voted.has(r.key)}
              onVote={() => onVote(r)}
              href={hrefFor(r.key)}
            />
          ))}
        </ul>
      ) : (
        <StateCard
          framed
          radius="2xl"
          illustration="task-templates"
          headingLevel={2}
          title={C.empty.title}
          body={C.empty.body}
          actions={
            <Button size="small" onClick={onRequest}>
              {C.request}
            </Button>
          }
        />
      )}
    </div>
  );
}

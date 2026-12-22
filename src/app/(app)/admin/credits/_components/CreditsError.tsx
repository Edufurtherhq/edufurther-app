import { CREDITS_STATES } from '@/lib/copy/adminCredits';
import { LoadError } from '@/components/molecules/StateCard/StateCard';
import { AdminSkeletonRows } from '../../_components/AdminTable';

/**
 * Q12: a Credits read that failed, with Try again: the shared admin load
 * error in Credits' words. `framed`: in its own card, where the list was.
 */
export function CreditsError({
  onRetry,
  framed = false,
}: {
  onRetry: () => void;
  framed?: boolean;
}) {
  return (
    <LoadError
      title={CREDITS_STATES.errorTitle}
      body={CREDITS_STATES.errorBody}
      retryLabel={CREDITS_STATES.retry}
      onRetry={onRetry}
      framed={framed}
    />
  );
}

/** Skeleton rows while a list loads (Admin.dc.html `skelRows`). */
export function SkeletonRows({ label, count = 5 }: { label: string; count?: number }) {
  return (
    <div aria-busy="true" role="status" aria-label={label}>
      <AdminSkeletonRows count={count} />
    </div>
  );
}

'use client';

import { HelpFooter } from '@/components/molecules/HelpFooter/HelpFooter';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { track } from '@/lib/analytics/track';
import { useFeatureRequest } from '@/lib/api/data/help';
import { remoteStatus } from '@/lib/api/data/queryStatus';
import { useAddComment } from '@/lib/api/data/helpRequests';
import { REQUEST_DETAIL_COPY as C } from '@/lib/copy/helpRequests';
import { useHelpPage } from '../../_components/useHelpPage';
import { requestHref } from './FeatureRequestsScreen';
import { RequestDetailView } from './RequestDetailView';
import { useRequestActions, writeFailed } from './useRequestActions';
import styles from './FeatureRequests.module.css';

/** `/help/requests/{key}` (Feature requests.dc.html, a request's page). */
export function RequestDetailScreen({ requestKey }: { requestKey: string }) {
  const { viewer, gate, role, contact, messaged } = useHelpPage(requestHref(requestKey));
  // A guest's gate shows instead, so nothing is read for one.
  const viewerRole = gate ? null : role;
  const detail = useFeatureRequest(requestKey, viewerRole);
  // The one request on screen: its vote state is all this page asks for.
  const { voted, toggleVote, toast, say } = useRequestActions(requestKey, viewerRole);
  const comment = useAddComment(requestKey, viewerRole);

  const post = async (body: string) => {
    try {
      await comment.mutateAsync(body);
      track('feature_request_commented', {});
      say(C.posted, 'success');
      return true;
    } catch (e) {
      say(writeFailed(e, C.commentFailed), 'error');
      return false;
    }
  };

  if (gate) return gate;
  const d = detail.data;
  // A removed request is missing even with an old copy on screen; any other
  // failed refetch keeps the request (data wins).
  const status =
    role === null
      ? 'loading'
      : detail.error?.kind === 'notFound'
        ? 'missing'
        : remoteStatus(detail);

  return (
    <div className={styles.page}>
      <RequestDetailView
        status={status}
        data={d ?? undefined}
        // Dates in the profile's time zone, not the device's.
        timeZone={viewer.kind === 'member' ? viewer.timeZone : undefined}
        voted={voted.has(requestKey)}
        onVote={() => d && toggleVote(d.request, 'detail')}
        onComment={post}
        commenting={comment.isPending}
        backHref="/help/requests"
        onRetry={detail.retry}
        retrying={detail.isLoading}
      />
      {status !== 'loading' && (
        <HelpFooter current="requests" contact={contact} onMessage={() => messaged('footer')} />
      )}
      <Snackbar message={toast?.message ?? null} stamp={toast?.stamp} tone={toast?.tone} />
    </div>
  );
}

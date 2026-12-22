'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { HelpFooter } from '@/components/molecules/HelpFooter/HelpFooter';
import { PageHeader } from '@/components/molecules/PageHeader/PageHeader';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { track } from '@/lib/analytics/track';
import { useFeatureRequests } from '@/lib/api/data/help';
import { remoteStatus } from '@/lib/api/data/queryStatus';
import { useCreateRequest, useSimilarRequests } from '@/lib/api/data/helpRequests';
import { REQUESTS_COPY as C, REQUEST_FORM_COPY } from '@/lib/copy/helpRequests';
import { useDebouncedValue } from '@/lib/utils/useDebouncedValue';
import { useHydrated } from '@/lib/utils/useHydrated';
import type { FeatureRequestSort } from '@/types/help';
import { useHelpPage } from '../../_components/useHelpPage';
import { FeatureRequestsView } from './FeatureRequestsView';
import { RequestFeatureForm, type RequestInput } from './RequestFeatureForm';
import { useRequestActions, writeFailed } from './useRequestActions';
import styles from './FeatureRequests.module.css';

/** Typing pauses this long before similar requests are asked for. */
const SIMILAR_DEBOUNCE_MS = 300;

export const requestHref = (key: string) => `/help/requests/${encodeURIComponent(key)}`;

/**
 * `/help/requests` (Feature requests.dc.html): the board, its sort, and Request
 * a feature. `startWithForm`: arrived by Help's "Request a feature" (`?new=1`).
 */
export function FeatureRequestsScreen({ startWithForm = false }: { startWithForm?: boolean }) {
  const { gate, role, contact, messaged } = useHelpPage('/help/requests');
  const [sort, setSort] = useState<FeatureRequestSort>('top');
  // A guest's gate shows instead, so nothing is read for one.
  const viewerRole = gate ? null : role;
  const list = useFeatureRequests(sort, viewerRole);

  const [formOpen, setFormOpen] = useState(startWithForm);
  // The form is a portal into document.body: drawn once the page is in the browser.
  const hydrated = useHydrated();
  const [typed, setTyped] = useState('');
  const settled = useDebouncedValue(typed, SIMILAR_DEBOUNCE_MS);
  const similar = useSimilarRequests(formOpen ? settled : '', viewerRole);
  const create = useCreateRequest(viewerRole);

  const { voted, toggleVote, toast, say } = useRequestActions(null, viewerRole);

  const openForm = () => {
    setTyped('');
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    // Closed is closed: a reload or Back mustn't open it again.
    if (window.location.search.includes('new='))
      window.history.replaceState(null, '', '/help/requests');
  };

  const send = async (input: RequestInput) => {
    try {
      const made = await create.mutateAsync(input);
      track('feature_request_submitted', {
        has_details: input.details !== '',
        type: input.type,
        area: input.area,
        similar_shown: similar.data?.length ?? 0,
      });
      closeForm();
      setSort('new');
      say(made.pending ? REQUEST_FORM_COPY.sentForCheck : REQUEST_FORM_COPY.sent, 'success');
      return true;
    } catch (e) {
      say(writeFailed(e, REQUEST_FORM_COPY.failed), 'error');
      return false;
    }
  };

  if (gate) return gate;
  // Error before empty: a failed read never says "No requests yet"; data that's
  // there wins, so a failed background refetch keeps the list.
  const status = role === null ? 'loading' : remoteStatus(list);

  return (
    <div className={styles.page}>
      <PageHeader
        title={C.title}
        subtitle={C.subtitle}
        actions={
          <Button size="small" onClick={openForm}>
            {C.request}
          </Button>
        }
      />
      <FeatureRequestsView
        status={status}
        requests={list.data?.requests}
        sort={sort}
        onSort={setSort}
        voted={voted}
        onVote={(r) => toggleVote(r, 'list')}
        hrefFor={requestHref}
        onRequest={openForm}
        onRetry={list.retry}
        retrying={list.isLoading}
      />
      {status !== 'loading' && (
        <HelpFooter current="requests" contact={contact} onMessage={() => messaged('footer')} />
      )}
      {formOpen && hydrated && role !== null && (
        <RequestFeatureForm
          role={role}
          similar={similar.data ?? []}
          voted={voted}
          onVote={(r) => toggleVote(r, 'similar')}
          onTitleChange={setTyped}
          onSubmit={send}
          sending={create.isPending}
          onClose={closeForm}
          contact={contact}
          onMessage={() => messaged('request_form')}
        />
      )}
      <Snackbar message={toast?.message ?? null} stamp={toast?.stamp} tone={toast?.tone} />
    </div>
  );
}

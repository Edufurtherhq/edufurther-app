'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { HelpFooter } from '@/components/molecules/HelpFooter/HelpFooter';
import { track } from '@/lib/analytics/track';
import type { WhatsNewEntry } from '@/lib/analytics/events';
import { useWhatsNew } from '@/lib/api/data/help';
import { useNewForYou } from '@/lib/api/data/helpUpdates';
import { HELP_PAGES } from '@/lib/copy/help';
import { UPDATES_GATE } from '@/lib/copy/helpUpdates';
import { useHelpPage } from '../../_components/useHelpPage';
import { useRetrying } from '../../_components/useRetrying';
import { WhatsNewView } from './WhatsNewView';

const ENTRIES: readonly WhatsNewEntry[] = ['menu', 'floating', 'footer', 'card'];
const entryOf = (from: string | null): WhatsNewEntry => ENTRIES.find((e) => e === from) ?? 'direct';
const REQUESTS_HREF = HELP_PAGES.find((p) => p.page === 'requests')?.href ?? '/help/requests';

/**
 * /help/whats-new: the only place that fetches. The role picks the updates
 * (role-tagged in ProductLift) and waits for /me, so neither role's list
 * flashes; seen is decided and marked by useNewForYou.
 */
export function WhatsNewScreen() {
  const { viewer, gate, role, contact, messaged } = useHelpPage('/help/whats-new', UPDATES_GATE);
  const q = useWhatsNew(role);
  const { retry, retrying } = useRetrying(q);
  const newForYou = useNewForYou(q.data);
  const from = useSearchParams().get('from');

  // Data wins over a later error: a failed refetch keeps the loaded page.
  const status = q.data ? 'ready' : q.error ? 'error' : 'loading';

  const sent = useRef(false);
  useEffect(() => {
    if (sent.current || !q.data || !role) return;
    sent.current = true;
    track('whats_new_viewed', {
      entry_point: entryOf(from),
      role,
      new_count: q.data.updates.filter((u) => newForYou.has(u.key)).length,
    });
  }, [q.data, role, from, newForYou]);

  if (gate) return gate;

  return (
    <WhatsNewView
      status={status}
      data={q.data ?? undefined}
      newForYou={newForYou}
      timeZone={viewer.kind === 'member' ? viewer.timeZone : undefined}
      onRetry={retry}
      retrying={retrying}
      requestsHref={REQUESTS_HREF}
      footer={
        <HelpFooter current="whatsnew" contact={contact} onMessage={() => messaged('footer')} />
      }
    />
  );
}

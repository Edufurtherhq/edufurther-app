'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { HelpFooter } from '@/components/molecules/HelpFooter/HelpFooter';
import { PageHeader } from '@/components/molecules/PageHeader/PageHeader';
import { track } from '@/lib/analytics/track';
import { useHelpIndex, useHelpSearch } from '@/lib/api/data/help';
import { viewStatus } from '@/lib/api/data/queryStatus';
import { HELP_SEARCH_MIN } from '@/lib/config/help';
import { HELP_COPY as C } from '@/lib/copy/help';
import { replaceQuery } from '@/lib/utils/replaceQuery';
import { useDebouncedValue } from '@/lib/utils/useDebouncedValue';
import { HelpHomeView, type HelpSearch } from './HelpHomeView';
import { useRetrying } from '@/app/_shell/help/useRetrying';
import { homeData, resultItems } from './helpModel';
import { useHelpPage } from './useHelpPage';
import styles from './HelpCentre.module.css';

/** Typing pauses this long before the search is asked. */
const SEARCH_DEBOUNCE_MS = 300;

/** `/help` (Help.dc.html): search, Popular and Browse by topic for the viewer's role. */
export function HelpScreen() {
  const { gate, role, contact, messaged } = useHelpPage('/help');
  const asked = gate ? null : role;
  const index = useHelpIndex(asked);
  // The words live in ?q=, so Back from an article finds the results again.
  const params = useSearchParams();
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const settled = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const search = useHelpSearch(settled, asked);
  const indexRetry = useRetrying(index);
  const searchRetry = useRetrying(search);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if ((p.get('q') ?? '') === settled) return;
    if (settled) p.set('q', settled);
    else p.delete('q');
    const s = p.toString();
    replaceQuery(`${window.location.pathname}${s ? `?${s}` : ''}`);
  }, [settled]);

  const data = useMemo(() => (index.data ? homeData(index.data) : undefined), [index.data]);
  // Under two characters nothing is asked and browsing stays; words still
  // settling, or on their way, show as loading.
  const typed = query.trim();
  const searchView: HelpSearch | null =
    typed.length < HELP_SEARCH_MIN
      ? null
      : typed !== settled || (search.isLoading && !search.data)
        ? { status: 'loading' }
        : search.error && !search.data
          ? { status: 'error', retry: searchRetry.retry, retrying: searchRetry.retrying }
          : { status: 'ready', results: resultItems(search.data?.results ?? [], index.data) };

  // One event per settled search: its length and count, never its words.
  const count = search.data?.results.length;
  useEffect(() => {
    if (settled.length < HELP_SEARCH_MIN || count === undefined || search.isLoading) return;
    track('help_searched', { query_length: settled.length, result_count: count });
  }, [settled, count, search.isLoading]);

  if (gate) return gate;
  // Data that's there wins: a failed background refetch never blanks the page.
  const status = viewStatus({ data: index.data ?? undefined, isError: !!index.error });

  return (
    <div className={styles.page}>
      <PageHeader title={C.title} subtitle={C.subtitle} />
      <HelpHomeView
        role={role ?? 'mentee'}
        status={role === null ? 'loading' : status}
        data={data}
        onRetry={indexRetry.retry}
        retrying={indexRetry.retrying}
        query={query}
        onQueryChange={setQuery}
        search={searchView}
        contact={contact}
        onMessage={() => messaged('empty_search')}
      />
      {status !== 'loading' && role !== null && (
        <HelpFooter current="help" contact={contact} onMessage={() => messaged('footer')} />
      )}
    </div>
  );
}

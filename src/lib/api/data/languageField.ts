'use client';

import { useState } from 'react';
import type { LanguageSearch } from '@/types/language';
import { useLanguageSearch } from './catalog';

/**
 * The reads behind a LanguageField: the common languages, by name in the order
 * given, and the catalog search for any other (run only once something's typed).
 */
export function useLanguageField(names: readonly string[]): LanguageSearch {
  const common = useLanguageSearch('', true);
  const [query, setQuery] = useState('');
  const search = useLanguageSearch(query, query.trim() !== '');
  return {
    common: names.flatMap((name) => {
      const hit = common.results.find((r) => r.label === name);
      return hit ? [{ id: hit.id, label: hit.label }] : [];
    }),
    query,
    onQueryChange: setQuery,
    results: search.results,
    status: search.status,
    commonLoading: common.status === 'loading' && common.results.length === 0,
    // Say so, with Try again, rather than show no chips as if there were none.
    commonFailed:
      common.status === 'error' ? { retry: common.retry, at: common.failedAt } : undefined,
  };
}

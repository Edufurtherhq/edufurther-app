'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCountries } from '@/lib/api/data/catalog';
import { patchQuery, type QueryPatch } from '@/lib/utils/queryParams';
import { useDebounced } from '@/lib/utils/useDebouncedValue';

/** Results update this long after typing stops; Enter applies at once (Design decisions §1). */
const SEARCH_DEBOUNCE_MS = 300;

/**
 * What Explore is filtered by. The search and the country live in the address
 * (`?q=&country=GB`): the landing page's search opens Explore with them, and a
 * refresh, a shared link or Back keeps them. Topics aren't in it.
 *
 * The country is checked against the catalog before it is asked for, because
 * the backend answers an unknown code with a 422. An unknown one leaves the
 * address; one the catalog couldn't confirm (it failed, or we're offline) is
 * ignored, so a bad link never costs anyone the list.
 */
export function useExploreFilters(online: boolean) {
  const pathname = usePathname() ?? '/explore';
  const params = useSearchParams();
  const linkQ = params?.get('q')?.trim() ?? '';
  const code = params?.get('country')?.trim().toUpperCase() ?? '';

  const [input, setInput] = useState(linkQ);
  // Asks when typing pauses; Enter and Clear ask at once.
  const [q, setQ] = useDebounced(input.trim(), SEARCH_DEBOUNCE_MS);
  const [offerings, setOfferings] = useState<string[]>([]);
  /** What the address brought, to tell a link's search from a typed one. */
  const [arrived, setArrived] = useState({ q: linkQ, code });

  // From the live address: two changes in one go must not undo each other.
  const patch = (p: QueryPatch) => patchQuery(pathname, window.location.search, p);

  // The search as the address last had it, whoever put it there. Our own write
  // coming back is no news, so it never overwrites what's being typed.
  const addressQ = useRef(linkQ);
  const writeQ = (next: string) => {
    if (next === addressQ.current) return;
    addressQ.current = next;
    patch({ q: next || null });
  };
  useEffect(() => {
    writeQ(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per settled search
  }, [q]);
  // A link clicked before typing settles: written now, ahead of its navigation.
  // Next drops a navigation under way when the address is written during it, so
  // the tap would do nothing. Back then finds the search too.
  useEffect(() => {
    const term = input.trim();
    if (term === addressQ.current) return;
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a[href]')) writeQ(term);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- per keystroke
  }, [input]);
  useEffect(() => {
    // Next tells us of a move a moment late: an older write of ours arriving
    // after a newer one is not news, so the live address decides.
    const live = new URLSearchParams(window.location.search).get('q')?.trim() ?? '';
    if (linkQ === addressQ.current || live === addressQ.current) return;
    // Someone else moved it: Back, or the Explore link in the nav.
    addressQ.current = linkQ;
    setInput(linkQ);
    setQ(linkQ);
    setArrived({ q: linkQ, code });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move of the address
  }, [linkQ]);

  const catalog = useCountries(code !== '');
  const known = code ? catalog.countries.find((c) => c.code === code) : undefined;
  const checkingCountry = code !== '' && catalog.status === 'loading' && online;
  const unknown = code !== '' && catalog.status === 'ready' && !known;
  useEffect(() => {
    if (unknown) patch({ country: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per bad link
  }, [unknown]);

  const country = known ? { code, name: known.label } : null;
  const clearSearch = () => {
    setInput('');
    setQ('');
  };
  const clearCountry = () => patch({ country: null });

  return {
    input,
    setInput,
    q,
    setQ,
    offerings,
    toggleOffering: (slug: string) =>
      setOfferings((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug])),
    country,
    /** A linked country isn't confirmed yet: ask for no mentors until it is. */
    checkingCountry,
    hasFilters: offerings.length > 0 || q.length > 0 || country !== null,
    source:
      offerings.length === 0 && q === arrived.q && code === arrived.code
        ? ('link' as const)
        : ('typed' as const),
    clearSearch,
    clearCountry,
    clearAll: () => {
      clearSearch();
      if (code) clearCountry();
      setOfferings([]);
    },
  };
}

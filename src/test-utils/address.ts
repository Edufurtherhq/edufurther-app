import { useSyncExternalStore } from 'react';

/**
 * `next/navigation`'s `useSearchParams` over jsdom's own address, for a screen
 * that keeps its state in the query. As in Next, history writes re-render what
 * reads them. A test file registers the mock (Vitest hoists `vi.mock`):
 *
 *   vi.mock('next/navigation', async () => (await import('@/test-utils/address')).navigation);
 */
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

// What Next has told the page, which can trail the address itself by a render.
let told = window.location.search;

/** Next catching up with an address already written; an older one can come late. */
export function tell(search: string) {
  told = search;
  listeners.forEach((l) => l());
}

/** Moves the address as someone else would: a link opened, Back, the nav. */
export function goTo(url: string) {
  window.history.replaceState(null, '', url);
  tell(window.location.search);
}

const router = { push: vi.fn(), replace: vi.fn() };
export const navigation = {
  useRouter: () => router,
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(useSyncExternalStore(subscribe, () => told)),
};

/** For `vi.mock('@/lib/utils/replaceQuery')`. */
export const history = { replaceQuery: vi.fn(goTo), pushQuery: vi.fn(goTo) };

import { pushQuery, replaceQuery } from './replaceQuery';

/** Query keys to set (a string) or drop (null); every other key stays as it is. */
export type QueryPatch = Readonly<Record<string, string | null>>;

/** `pathname` with `params` and `patch` applied: `/x` when nothing is left. */
export function queryHref(
  pathname: string,
  params: { toString(): string },
  patch: QueryPatch,
): string {
  const next = new URLSearchParams(params.toString());
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) next.delete(k);
    else next.set(k, v);
  }
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Changes some of this page's query parameters and keeps the rest (a shared
 * link's utm_*, the dev `mockViewer`): a tab, a filter, a panel kept in the
 * URL. `replace` by default; `push` for a step Back should return from.
 */
export function patchQuery(
  pathname: string,
  params: { toString(): string },
  patch: QueryPatch,
  how: 'replace' | 'push' = 'replace',
): void {
  const url = queryHref(pathname, params, patch);
  if (how === 'push') pushQuery(url);
  else replaceQuery(url);
}

/**
 * Takes one-shot parameters (a return flag, an error, a campaign channel) out
 * of the address once read, from the live location, so a reload or a share
 * doesn't carry them. The hash stays. Returns whether any was there.
 */
export function dropParams(...keys: string[]): boolean {
  const url = new URL(window.location.href);
  if (!keys.some((k) => url.searchParams.has(k))) return false;
  for (const k of keys) url.searchParams.delete(k);
  replaceQuery(url.pathname + url.search + url.hash);
  return true;
}

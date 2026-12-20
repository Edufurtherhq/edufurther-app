import type { WrapEntry } from '@/lib/analytics/events';

/**
 * The year-end letter opens over Home from the URL (PRD 32): `?wrap=2026`,
 * and `&from=email` on the December email's link. The query is the letter's
 * address, so a redirect between homes keeps it.
 */
export const WRAP_PARAM = 'wrap';
const FROM_PARAM = 'from';

/** The letter year the URL asks for, or null (absent or not a year). */
export function wrapYear(params: URLSearchParams): number | null {
  const v = params.get(WRAP_PARAM);
  return v && /^\d{4}$/.test(v) ? Number(v) : null;
}

const FROM_ENTRIES: ReadonlySet<string> = new Set<WrapEntry>(['email', 'banner', 'home_link']);

/**
 * How the URL brought them: the email, Home's banner or its slim bar say so
 * (`from=`); any other link is a link.
 */
export function wrapEntry(params: URLSearchParams): WrapEntry {
  const from = params.get(FROM_PARAM);
  return from && FROM_ENTRIES.has(from) ? (from as WrapEntry) : 'link';
}

/** The URL with the letter asked for: Home's banner and slim bar open it so. */
export function withWrapQuery(
  pathname: string,
  params: URLSearchParams,
  year: number,
  from: WrapEntry,
): string {
  const q = new URLSearchParams(params);
  q.set(WRAP_PARAM, String(year));
  q.set(FROM_PARAM, from);
  return `${pathname}?${q}`;
}

/**
 * The Platform wrap's page (PRD 32 PR 7), `/wrapped/<year>`: one address for
 * signed-in mentors and the public. The route exists from PR 7a, but Home
 * links to it only once this is on: the owner's call, at go-live (on with the
 * backend's switch, Dec 2026). The link still needs the edition in /current
 * with platform_wrap on, so the backend's switch alone ends it (1 Feb 2027).
 */
export const PLATFORM_WRAP_PAGE_LIVE = true;
export const platformWrapHref = (year: number) => `/wrapped/${year}`;

/** `path` carrying the wrap query from `params`, if there is one. */
export function keepWrapQuery(path: string, params: URLSearchParams): string {
  const year = wrapYear(params);
  if (year === null) return path;
  const q = new URLSearchParams({ [WRAP_PARAM]: String(year) });
  const from = params.get(FROM_PARAM);
  if (from) q.set(FROM_PARAM, from);
  return `${path}${path.includes('?') ? '&' : '?'}${q}`;
}

/** The URL with the wrap query taken off (the letter closed). */
export function withoutWrapQuery(pathname: string, params: URLSearchParams): string {
  const q = new URLSearchParams(params);
  q.delete(WRAP_PARAM);
  q.delete(FROM_PARAM);
  const s = q.toString();
  return s ? `${pathname}?${s}` : pathname;
}

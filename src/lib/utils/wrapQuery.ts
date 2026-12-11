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

/** How the URL brought them: the email says so; any other link is a link. */
export function wrapEntry(params: URLSearchParams): WrapEntry {
  return params.get(FROM_PARAM) === 'email' ? 'email' : 'link';
}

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

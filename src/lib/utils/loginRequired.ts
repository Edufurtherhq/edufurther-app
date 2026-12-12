import { OTHER_ROUTE, routeTemplate } from '@/lib/analytics/route';

/**
 * Pages a signed-out visitor may open (owner, 2026-11-12): Explore and mentor
 * profiles (browse, and book as a guest), invite links, thank-you video
 * links, the Platform wrap, and the ways in. `/`
 * routes each viewer to their own home itself.
 */
const PUBLIC_PAGES = new Set([
  '/',
  '/explore',
  '/mentors/[handle]',
  // Old app profile links: they only redirect to /mentors.
  '/profile/[id]',
  '/invite/[code]',
  // The thank-you video link: the token is the credential (decision 372).
  '/thank-you/[token]',
  // The Platform wrap's public page (PRD 32 PR 7): anyone, signed in or not.
  '/wrapped/[year]',
  '/login',
  '/signup',
]);

/**
 * Whether a signed-out visitor is sent to log in for this path: every page the
 * app has (the route list that mirrors `src/app`) except the public ones, so a
 * new screen is members-only unless it's added above. An unknown path isn't a
 * page: it gets the 404, never a login. Route handlers (`/auth/...`,
 * `/sessions/{id}/enter`) aren't pages either.
 */
export function loginRequired(pathname: string): boolean {
  const template = routeTemplate(pathname);
  return template !== OTHER_ROUTE && !PUBLIC_PAGES.has(template);
}

/** Where a signed-out visitor goes instead, back to this page after logging in. */
export function loginPathFor(pathname: string, search: string): string {
  return `/login?next=${encodeURIComponent(`${pathname}${search}`)}`;
}

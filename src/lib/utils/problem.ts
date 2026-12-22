/**
 * The one Problem Details `type` reader (RFC 9457). The backend sends a type
 * as a bare path (`/problems/insufficient-credit`) or a full URL
 * (`https://api.edufurther.com/problems/insufficient-credit`), so a type
 * matches by its `/problems/<slug>` ending, never by equality. Pure, so a
 * component, a util and the data layer all use this one (errors.ts re-exports
 * it).
 */

/** The `type` that `source` carries: an ApiError, a parsed body, or the type string itself. */
function typeOf(source: unknown): string | undefined {
  const type =
    typeof source === 'string'
      ? source
      : source && typeof source === 'object'
        ? (source as { type?: unknown }).type
        : undefined;
  return typeof type === 'string' ? type : undefined;
}

/** The ending a type must have: `problem` is a slug or a `/problems/<slug>` constant. */
const ending = (problem: string) =>
  problem.startsWith('/problems/') ? problem : `/problems/${problem}`;

/**
 * True when `source` names the problem `problem` (`'join-window-closed'`, or
 * a constant such as `'/problems/join-window-closed'`). Anything without a
 * string `type` is never a match, and the slug is whole: `booking-overlap`
 * never matches `/problems/other-booking-overlap`.
 */
export function isProblem(source: unknown, problem: string): boolean {
  return typeOf(source)?.endsWith(ending(problem)) ?? false;
}

/**
 * The type's last path segment (`/problems/insufficient-credit` →
 * `insufficient-credit`), or undefined when there is no string type. Not
 * validated: a caller that reports it decides what a slug may look like.
 */
export function problemSlug(source: unknown): string | undefined {
  return typeOf(source)?.split('/').filter(Boolean).pop();
}

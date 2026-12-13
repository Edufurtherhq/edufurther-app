import type { WrapEdition } from '@/lib/api/data/wraps';

/**
 * The link a mentor shares (PRD 32): the public page, with their handle as
 * `ref` (the page only notes that one is present) and the campaign tags.
 * No handle: no `ref`.
 */
export function platformShareUrl(origin: string, year: number, handle: string | null): string {
  const q = new URLSearchParams();
  if (handle) q.set('ref', handle);
  q.set('utm_source', 'share');
  q.set('utm_medium', 'social');
  q.set('utm_campaign', `platform_wrap_${year}`);
  return `${origin}/wrapped/${year}?${q}`;
}

/**
 * Which read the page makes: not yet known, the signed-in one, the public one,
 * or none because a member's own list failed (the page offers Try again).
 */
export type PlatformRead = 'waiting' | 'member' | 'public' | 'listFailed';

/** This year's Platform wrap in /wraps/current, when it is listed and switched on. */
export function platformEditionFor(
  editions: readonly WrapEdition[] | null,
  year: number,
): WrapEdition | null {
  return editions?.find((e) => e.kind === 'platform' && e.year === year && e.platformWrap) ?? null;
}

/**
 * A member whose /wraps/current lists this year's Platform wrap reads it
 * signed in (the private read also works before the public link is on, and
 * for an admin's preview); everyone else, and a member whose list hasn't it,
 * reads the public page. A member whose list failed reads nothing: before the
 * public link is on, the public read is a 404, and "not found" would be untrue. Nothing is read until the viewer and
 * their list are known, so the page never asks twice.
 */
export function readFor(
  viewerKind: string,
  current: { data: readonly WrapEdition[] | null; isLoading: boolean; error: unknown },
  year: number,
): PlatformRead {
  if (viewerKind === 'loading') return 'waiting';
  if (viewerKind !== 'member') return 'public';
  // Only with nothing to read from: a failed background refetch keeps the list.
  if (current.error && current.data === null) return 'listFailed';
  if (current.isLoading || current.data === null) return 'waiting';
  return platformEditionFor(current.data, year) ? 'member' : 'public';
}

import type { WrapEdition } from '@/lib/api/data/wraps';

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

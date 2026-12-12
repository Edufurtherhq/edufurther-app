import type { WrapEdition } from '@/lib/api/data/wraps';

/** Which read the page makes: not yet known, the signed-in one, or the public one. */
export type PlatformRead = 'waiting' | 'member' | 'public';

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
 * for an admin's preview); everyone else, and a member whose list failed or
 * hasn't it, reads the public page. Nothing is read until the viewer and
 * their list are known, so the page never asks twice.
 */
export function readFor(
  viewerKind: string,
  current: { data: readonly WrapEdition[] | null; isLoading: boolean; error: unknown },
  year: number,
): PlatformRead {
  if (viewerKind === 'loading') return 'waiting';
  if (viewerKind !== 'member') return 'public';
  if (current.error) return 'public';
  if (current.isLoading || current.data === null) return 'waiting';
  return platformEditionFor(current.data, year) ? 'member' : 'public';
}

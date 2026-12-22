import type { components } from '@/lib/api/generated/schema';
import { DELETED_NAME } from '@/lib/copy/bookings';
import { coverKey } from '@/lib/utils/cover';
import { clampFocus, fullName, personCover, personInitials } from '@/lib/utils/person';
import type { PersonFace } from '@/types/person';

type S = components['schemas'];

/** The fields a face reads; booking parties and chat people both carry them. */
export type WirePersonFace = Pick<
  S['PersonRead'],
  'id' | 'deleted' | 'first_name' | 'last_name' | 'avatar_url' | 'avatar_focus' | 'cover_color'
>;

/**
 * The wire person → name, initials, photo and colour. A deleted account keeps
 * its row (the session or chat still happened) but loses everything that
 * identifies it, dropped here rather than trusted to arrive null: "Deleted
 * user", no initials, no photo, and the id's colour, never their chosen one.
 */
export function toPersonFace(p: WirePersonFace): PersonFace {
  const first = (!p.deleted && p.first_name?.trim()) || '';
  const last = (!p.deleted && p.last_name?.trim()) || '';
  const name = fullName(first, last);
  return {
    id: p.id,
    name: p.deleted || !name ? DELETED_NAME : name,
    // A live account with only a surname keeps it: "Waiting for Okafor to
    // confirm", not "Waiting for Deleted user".
    firstName: p.deleted ? DELETED_NAME : first || name || DELETED_NAME,
    initials: p.deleted ? '' : personInitials(first, last),
    avatarUrl: p.deleted ? null : (p.avatar_url ?? null),
    avatarFocus: p.deleted ? null : clampFocus(p.avatar_focus),
    cover: personCover(p.id, coverKey(p.deleted ? null : p.cover_color)),
  };
}

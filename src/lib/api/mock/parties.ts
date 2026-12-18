import type { components } from '@/lib/api/generated/schema';

type S = components['schemas'];

/**
 * A session's party as the session reads send it (PartyRead): one builder for
 * every mock that answers a session, so a field added to the contract lands
 * in all of them at once.
 */
export const mockParty = (
  id: string,
  first: string,
  last: string | null = null,
  zone = 'Africa/Lagos',
  // Both, one, or neither: all three render differently (backend #409).
  edu: { degree?: string | null; institution?: string | null } = {},
): S['PartyRead'] => ({
  id,
  deleted: false,
  first_name: first,
  last_name: last,
  avatar_url: null,
  cover_art: 'none' as const,
  avatar_focus: null,
  timezone: zone,
  joined_at: null,
  attendance_status: 'pending',
  degree: edu.degree ?? null,
  institution: edu.institution ?? null,
});

import type { CoverKey } from '@/lib/utils/cover';
import type { PhotoFocus } from '@/lib/utils/person';

/**
 * How a person is shown wherever they appear beside a session or a chat: the
 * one shape booking parties and chat people share, built by `toPersonFace`.
 */
export type PersonFace = {
  id: string;
  /** Full name, or "Deleted user" when the account is gone or has no name. */
  name: string;
  /** First name alone, for copy that addresses them ("Notes from Amara"). */
  firstName: string;
  /** '' on a deleted account, so the avatar draws the person glyph. */
  initials: string;
  avatarUrl: string | null;
  avatarFocus: PhotoFocus | null;
  /** Their colour, for the initials avatar: the same one their profile uses. */
  cover: CoverKey;
};

import type { components } from '@/lib/api/generated/schema';

type WireThankYouInvite = components['schemas']['ThankYouInviteRead'];

/**
 * MOCK of the thank-you video invites (decision 372). One
 * token per state the page draws; any other token is a 404 (expired).
 *
 *   ty-demo      invited: Chiamaka thanks Mariam, with a profile link and a send-by date
 *   ty-demo-*    a fresh ty-demo of its own (any suffix), for running the flow again
 *   ty-plain     invited: no names, no profile link (the date is always sent)
 *   ty-slow      invited: the upload is taken, but the host never finishes (slow copy)
 *   ty-uploaded  uploaded already ("We already have your video")
 *   ty-approved  approved (the same screen)
 *   ty-taken     invited, but the upload is refused 409 video-already-received
 *   ty-limited   invited, the upload is refused 429 (Retry-After 10 minutes)
 *   ty-hostfail  invited, the upload is refused 502 (the host failed)
 *   ty-down      invited, the upload is refused 503 (uploads off)
 *
 * A token's upload lands in this server's memory; ten minutes later it is
 * invited again, so a review can be run twice.
 */
const DEMO: WireThankYouInvite = {
  mentee_first_name: 'Chiamaka',
  mentor_first_name: 'Mariam',
  status: 'invited',
  max_seconds: 90,
  mentor_slug: 'mariam-alamata',
  send_by: '2026-12-20',
};
const PLAIN: WireThankYouInvite = {
  mentee_first_name: null,
  mentor_first_name: null,
  status: 'invited',
  max_seconds: 90,
  mentor_slug: null,
  send_by: '2026-12-20',
};

const INVITES: Record<string, WireThankYouInvite> = {
  'ty-demo': DEMO,
  'ty-plain': PLAIN,
  'ty-slow': DEMO,
  'ty-uploaded': { ...DEMO, status: 'uploaded' },
  'ty-approved': { ...DEMO, status: 'approved' },
  'ty-taken': DEMO,
  'ty-limited': DEMO,
  'ty-hostfail': DEMO,
  'ty-down': DEMO,
};

/** How the upload start answers for a token (`ok`: an upload URL). */
export type MockStart = 'ok' | 'taken' | 'limited' | 'hostfail' | 'down';
const STARTS: Record<string, MockStart> = {
  'ty-taken': 'taken',
  'ty-limited': 'limited',
  'ty-hostfail': 'hostfail',
  'ty-down': 'down',
};

/** The host "processes" for this long after the PUT. */
export const MOCK_PROCESSING_MS = 4000;
const RESET_MS = 10 * 60_000;
const uploadedAt = new Map<string, number>();

const inviteFor = (token: string): WireThankYouInvite | undefined =>
  INVITES[token] ?? (token.startsWith('ty-demo-') ? DEMO : undefined);

export function mockThankYouInvite(token: string, now = Date.now()): WireThankYouInvite | null {
  const invite = inviteFor(token);
  if (!invite) return null;
  const at = uploadedAt.get(token);
  if (at !== undefined && now - at > RESET_MS) uploadedAt.delete(token);
  const done = at !== undefined && now - at <= RESET_MS && now - at >= MOCK_PROCESSING_MS;
  if (invite.status === 'invited' && done && token !== 'ty-slow') {
    return { ...invite, status: 'uploaded' };
  }
  return invite;
}

export function mockThankYouStart(token: string): MockStart | null {
  const invite = mockThankYouInvite(token);
  if (!invite) return null;
  if (invite.status !== 'invited') return 'taken';
  return STARTS[token] ?? 'ok';
}

/** The PUT arrived (the mock upload target, keyed by the token: the mock's are not secret). */
export function mockThankYouUploaded(token: string, now = Date.now()): boolean {
  if (!inviteFor(token)) return false;
  uploadedAt.set(token, now);
  return true;
}

/** Tests only. */
export function resetMockThankYou(): void {
  uploadedAt.clear();
}

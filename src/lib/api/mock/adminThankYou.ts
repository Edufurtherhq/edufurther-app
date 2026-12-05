import type { components } from '@/lib/api/generated/schema';
import type { MockResult } from './respond';

type S = components['schemas'];
type WireAdminThankYouVideo = S['AdminThankYouVideoRead'];
type WireAdminThankYouPage = S['Page_AdminThankYouVideoRead_'];
type WireRemindResult = S['ThankYouRemindRead'];
type RemindSkipReason = S['RemindSkip'];
type WireAdminThankYouPlayback = S['AdminThankYouPlaybackRead'];
type WireAdminThankYouStatus = S['ThankYouInviteStatus'];

/**
 * The phase A thank-you invites (ENABLE_MOCK_API=1 only), as marketing's
 * review list sees them: the design's people, one per state, kept on
 * globalThis so a decision survives a reload until the server restarts.
 *
 * Playback answers a `mock-` id the player wrapper (lib/vendor/mux) draws as a
 * still frame, never a call to the video host. FAIL plays as a failure, so
 * "Reload video" can be seen; HOST refuses its delete with the host's 502;
 * TAKEN was reviewed by someone else (409). Ids are UUIDs, as the API's are:
 * the review's address opens nothing else.
 *
 * Reminders (Waiting for video): Kemi was reminded an hour ago (the confirm
 * skips her), Ama on Nov 28; Musa has an automatic reminder due (the server's
 * `reminded_recently`). Each other skip reason has a mentee of its own (SKIP),
 * Lola's send takes 20 seconds, and any send that includes Ife answers 503
 * (reminders switched off).
 *
 * Credit gifts (Approved): Ngozi and Emeka are the credits mock's own mentees,
 * so a gift lands in their history; the rest name accounts that mock doesn't
 * know (the grant's `unresolved`), and Peace's account was deleted (no id).
 */
export const mockThankYouId = (n: number) =>
  `7e3a5c10-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
export const MOCK_THANK_YOU = {
  taken: mockThankYouId(2),
  fail: mockThankYouId(3),
  host: mockThankYouId(4),
};

const MENTOR = '7f9c1a52-0000-4000-8000-0000000000';
type Seed = [
  id: string,
  mentee: string,
  mentor: string,
  day: string,
  secs: number,
  status: WireAdminThankYouStatus,
  reason?: string,
];
const SEED: Seed[] = [
  [mockThankYouId(1), 'Chiamaka Okafor', 'Ada', '2026-12-02', 48, 'uploaded'],
  [MOCK_THANK_YOU.taken, 'Tunde Bakare', 'Mariam', '2026-12-02', 55, 'uploaded'],
  [MOCK_THANK_YOU.fail, 'Efua Asante', 'Kwame', '2026-12-01', 31, 'uploaded'],
  [MOCK_THANK_YOU.host, 'Ngozi Eze', 'Ifeoma', '2026-11-30', 59, 'approved'],
  [
    mockThankYouId(5),
    'Bolu Adebayo',
    'Chidi',
    '2026-11-29',
    44,
    'rejected',
    'The sound is too quiet to hear.',
  ],
  [mockThankYouId(6), 'Zainab Musa', 'Yusuf', '2026-11-28', 0, 'invited'],
  [mockThankYouId(7), 'Kemi Ojo', 'Ada', '2026-11-28', 0, 'invited'],
  [mockThankYouId(8), 'Ama Kufuor', 'Tunde', '2026-11-27', 0, 'invited'],
  [mockThankYouId(9), 'Musa Idris', 'Ngozi', '2026-11-27', 0, 'invited'],
  [mockThankYouId(10), 'Halima Bello', 'Seun', '2026-11-20', 38, 'withdrawn'],
  [mockThankYouId(11), 'Tobi Ade', 'Kunle', '2026-11-26', 0, 'invited'],
  [mockThankYouId(12), 'Sade Lawal', 'Ada', '2026-11-26', 0, 'invited'],
  [mockThankYouId(13), 'Femi Okon', 'Mariam', '2026-11-25', 0, 'invited'],
  [mockThankYouId(14), 'Uche Nwosu', 'Kwame', '2026-11-25', 0, 'invited'],
  [mockThankYouId(15), 'Bisi Alade', 'Ifeoma', '2026-11-24', 0, 'invited'],
  [mockThankYouId(16), 'Dayo Ojo', 'Chidi', '2026-11-24', 0, 'invited'],
  [mockThankYouId(17), 'Grace Obi', 'Yusuf', '2026-11-23', 0, 'invited'],
  [mockThankYouId(18), 'Lola Badmus', 'Tunde', '2026-11-23', 0, 'invited'],
  [mockThankYouId(19), 'Ife Nwankwo', 'Ngozi', '2026-11-22', 0, 'invited'],
  [mockThankYouId(20), 'Emeka Nwosu', 'Kunle', '2026-11-21', 52, 'approved'],
  [mockThankYouId(21), 'Peace Danjuma', 'Ada', '2026-11-21', 40, 'approved'],
];

/** Mentee accounts: the credits mock's where it has them, none for a deleted one. */
const MENTEE_ID: Record<string, string | null> = {
  [MOCK_THANK_YOU.host]: 'a0b1c2d3-2099-4999-8e0f-1a2b3c4d2099',
  [mockThankYouId(20)]: 'e5f6a7b8-2027-4277-9d8c-7b6a5f4e2027',
  [mockThankYouId(21)]: null,
};
const menteeIdOf = (id: string, i: number) =>
  id in MENTEE_ID
    ? (MENTEE_ID[id] ?? null)
    : `5e1d0000-0000-4000-8000-0000000000${String(i).padStart(2, '0')}`;

/** Reminder skips the server decides, one mentee each (Musa: an automatic one is due). */
const SKIP: Record<string, RemindSkipReason> = {
  [mockThankYouId(9)]: 'reminded_recently',
  [mockThankYouId(11)]: 'opted_out',
  [mockThankYouId(12)]: 'no_contact',
  [mockThankYouId(13)]: 'expired',
  [mockThankYouId(14)]: 'send_failed',
  [mockThankYouId(15)]: 'send_unknown',
  [mockThankYouId(16)]: 'not_invited',
  [mockThankYouId(17)]: 'not_found',
};
export const MOCK_REMIND = { slow: mockThankYouId(18), off: mockThankYouId(19) };
const LAST_REMINDED: Record<string, () => string> = {
  [mockThankYouId(7)]: () => new Date(Date.now() - 60 * 60_000).toISOString(),
  [mockThankYouId(8)]: () => '2026-11-28T09:00:00Z',
};

function seed(): WireAdminThankYouVideo[] {
  return SEED.map(([id, mentee, mentor, day, secs, status, reason], i) => {
    const [first, last] = mentee.split(' ');
    const clip = status === 'uploaded' || status === 'approved' || status === 'rejected';
    const at = `${day}T10:00:00Z`;
    return {
      id,
      campaign: 'thank-you-2026',
      status,
      mentee_first_name: first ?? null,
      mentee_last_name: last ?? null,
      mentee_id: menteeIdOf(id, i),
      mentor_id: `${MENTOR}${String(i).padStart(2, '0')}`,
      mentor_first_name: mentor,
      mentor_last_name: 'Mentor',
      consent_at: secs ? at : null,
      consent_version: secs ? '2026-11' : null,
      duration_seconds: secs || null,
      has_clip: clip,
      created_at: at,
      updated_at: at,
      reviewed_by: status === 'approved' || status === 'rejected' ? 'admin-2' : null,
      reviewed_at: status === 'approved' || status === 'rejected' ? at : null,
      review_reason: reason ?? null,
      last_reminded_at: LAST_REMINDED[id]?.() ?? null,
    };
  });
}

const store = globalThis as { __efThankYouVideos?: WireAdminThankYouVideo[] };
const all = () => (store.__efThankYouVideos ??= seed());

/** Back to the seed (tests). */
export function resetMockThankYou() {
  store.__efThankYouVideos = seed();
}

const STATUSES = new Set<string>(['invited', 'uploaded', 'approved', 'rejected', 'withdrawn']);
const MAX = 50;

/** A page by offset cursor; a bad status, limit or cursor is the API's 422 (null). */
export function thankYouPage(
  status: string | null,
  limit: string | null,
  cursor: string | null,
): WireAdminThankYouPage | null {
  if (status !== null && !STATUSES.has(status)) return null;
  const n = limit === null ? 10 : Number(limit);
  if (!Number.isInteger(n) || n < 1 || n > MAX) return null;
  if (cursor !== null && !/^\d+$/.test(cursor)) return null;
  const rows = all().filter((r) => status === null || r.status === status);
  const from = cursor ? Number(cursor) : 0;
  return {
    data: rows.slice(from, from + n),
    next_cursor: from + n < rows.length ? String(from + n) : null,
  };
}

const find = (id: string) => all().find((r) => r.id === id);
const reviewable = (s: WireAdminThankYouStatus) =>
  s === 'uploaded' || s === 'approved' || s === 'rejected';

/** A 10-minute signed playback; only while there is a clip, else 404. */
/** One row (a deep link); null for an unknown id, the 404. */
export function thankYouVideo(id: string): WireAdminThankYouVideo | null {
  return find(id) ?? null;
}

export function thankYouPlayback(id: string): WireAdminThankYouPlayback | null {
  const row = find(id);
  if (!row || !row.has_clip) return null;
  return {
    playback_id: id === MOCK_THANK_YOU.fail ? 'mock-fail' : `mock-${id}`,
    token: `mock-token-${id}`,
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  };
}

const NOT_REVIEWABLE = { type: '/problems/video-not-reviewable', title: 'Not reviewable' };

/** Approve or reject: only a clip that's there; TAKEN is reviewed elsewhere first. */
export function reviewThankYou(
  id: string,
  verdict: 'approved' | 'rejected',
  reason: string | null,
): MockResult<WireAdminThankYouVideo, 200> {
  const row = find(id);
  if (!row) return { ok: false, status: 404, problem: {} };
  if (id === MOCK_THANK_YOU.taken && row.status === 'uploaded') {
    Object.assign(row, {
      status: 'approved',
      reviewed_by: 'admin-2',
      reviewed_at: new Date().toISOString(),
    });
    return { ok: false, status: 409, problem: NOT_REVIEWABLE };
  }
  if (!reviewable(row.status)) return { ok: false, status: 409, problem: NOT_REVIEWABLE };
  const at = new Date().toISOString();
  Object.assign(row, {
    status: verdict,
    reviewed_by: 'admin-1',
    reviewed_at: at,
    updated_at: at,
    review_reason: reason,
  });
  return { ok: true, status: 200, body: row };
}

/** Delete at the host, then mark withdrawn; idempotent. HOST is the host's 502. */
export function withdrawThankYou(id: string): MockResult<WireAdminThankYouVideo, 200> {
  const row = find(id);
  if (!row) return { ok: false, status: 404, problem: {} };
  if (id === MOCK_THANK_YOU.host && row.status !== 'withdrawn')
    return { ok: false, status: 502, problem: { title: 'Bad gateway' } };
  if (row.status !== 'withdrawn')
    Object.assign(row, {
      status: 'withdrawn',
      has_clip: false,
      updated_at: new Date().toISOString(),
    });
  return { ok: true, status: 200, body: row };
}

const DAY_MS = 24 * 60 * 60_000;

/**
 * POST /admin/thank-you-videos/remind: each id sent or skipped, as backend
 * #759 decides it. `off` is the 503; `slow` asks the route to wait.
 */
export function remindThankYou(ids: string[]): {
  off: boolean;
  slow: boolean;
  body: WireRemindResult;
} {
  const body: WireRemindResult = { sent: [], skipped: [] };
  const off = ids.includes(MOCK_REMIND.off);
  const skip = (id: string, reason: RemindSkipReason) => body.skipped.push({ id, reason });
  if (off) return { off, slow: false, body };
  const now = Date.now();
  for (const id of ids) {
    const row = find(id);
    if (!row || SKIP[id] === 'not_found') skip(id, 'not_found');
    else if (SKIP[id]) {
      skip(id, SKIP[id]);
      // The outcome isn't known: the stamp is kept, so it isn't retried straight away.
      if (SKIP[id] === 'send_unknown') row.last_reminded_at = new Date(now).toISOString();
    } else if (row.status !== 'invited') skip(id, 'not_invited');
    else if (row.last_reminded_at && now - Date.parse(row.last_reminded_at) < DAY_MS)
      skip(id, 'reminded_recently');
    else {
      row.last_reminded_at = new Date(now).toISOString();
      body.sent.push(id);
    }
  }
  return { off, slow: ids.includes(MOCK_REMIND.slow), body };
}

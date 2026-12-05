import {
  MOCK_REMIND,
  MOCK_THANK_YOU,
  mockThankYouId as ty,
  resetMockThankYou,
  remindThankYou,
  reviewThankYou,
  thankYouPage,
  thankYouPlayback,
  thankYouVideo,
  withdrawThankYou,
} from './adminThankYou';
import { reviewReason } from './adminThankYouBody';

beforeEach(() => resetMockThankYou());

const post = (body?: string) =>
  new Request('http://x/', { method: 'POST', ...(body === undefined ? {} : { body }) });

describe('mock thank-you videos', () => {
  it('approved rows carry their mentee’s account; Peace’s was deleted (none)', () => {
    const rows = thankYouPage('approved', '50', null)!.data;
    expect(rows.find((r) => r.id === MOCK_THANK_YOU.host)!.mentee_id).toBe(
      'a0b1c2d3-2099-4999-8e0f-1a2b3c4d2099',
    );
    expect(rows.find((r) => r.id === ty(21))!.mentee_id).toBeNull();
  });
  it('pages one status by offset cursor; a bad status, limit or cursor is a 422', () => {
    const first = thankYouPage('invited', '2', null)!;
    expect(first.data.map((r) => r.status)).toEqual(['invited', 'invited']);
    expect(first.next_cursor).toBe('2');
    expect(thankYouPage('invited', '2', '2')!.next_cursor).toBe('4');
    expect(thankYouPage('invited', '20', null)!.next_cursor).toBeNull();
    expect(thankYouPage(null, null, null)!.data.length).toBe(10);
    expect(thankYouPage('nope', null, null)).toBeNull();
    expect(thankYouPage(null, '51', null)).toBeNull();
    expect(thankYouPage(null, null, 'x')).toBeNull();
  });

  it('one row by id (a deep link); an unknown id is the 404', () => {
    expect(thankYouVideo(ty(5))).toMatchObject({ id: ty(5), status: 'rejected' });
    expect(thankYouVideo('nope')).toBeNull();
  });

  it('playback only while there is a clip, with a mock id the player never sends to the host', () => {
    expect(thankYouPlayback(ty(1))!.playback_id).toBe(`mock-${ty(1)}`);
    expect(thankYouPlayback(MOCK_THANK_YOU.fail)!.playback_id).toBe('mock-fail');
    expect(thankYouPlayback(ty(6))).toBeNull();
  });

  it('review: a verdict with its reason; nothing to review is a 409; TAKEN was reviewed first', () => {
    const ok = reviewThankYou(ty(1), 'rejected', 'Too quiet');
    expect(ok.ok && ok.body).toMatchObject({ status: 'rejected', review_reason: 'Too quiet' });
    expect(reviewThankYou(ty(6), 'approved', null)).toMatchObject({ ok: false, status: 409 });
    expect(reviewThankYou(MOCK_THANK_YOU.taken, 'approved', null)).toMatchObject({
      ok: false,
      status: 409,
    });
    expect(
      thankYouPage('approved', null, null)!.data.some((r) => r.id === MOCK_THANK_YOU.taken),
    ).toBe(true);
    expect(reviewThankYou('nope', 'approved', null)).toMatchObject({ ok: false, status: 404 });
  });

  it('withdraw is idempotent; HOST is the host refusing (502)', () => {
    expect(withdrawThankYou(ty(1))).toMatchObject({ ok: true, body: { status: 'withdrawn' } });
    expect(withdrawThankYou(ty(1))).toMatchObject({ ok: true });
    expect(withdrawThankYou(MOCK_THANK_YOU.host)).toMatchObject({ ok: false, status: 502 });
  });

  it('the review body: none, a trimmed reason, or a 422 for another key or over 1000', async () => {
    expect(await reviewReason(post())).toBeNull();
    expect(await reviewReason(post(JSON.stringify({ reason: '  hi  ' })))).toBe('hi');
    expect(await reviewReason(post(JSON.stringify({ reason: '   ' })))).toBeNull();
    expect(await reviewReason(post(JSON.stringify({ note: 'x' })))).toBe(false);
    expect(await reviewReason(post(JSON.stringify({ reason: 'x'.repeat(1001) })))).toBe(false);
    expect(await reviewReason(post('{'))).toBe(false);
  });

  describe('reminders', () => {
    it('sends to a waiting invite and stamps it; a second send inside a day is skipped', () => {
      expect(remindThankYou([ty(6)]).body).toEqual({ sent: [ty(6)], skipped: [] });
      expect(thankYouVideo(ty(6))!.last_reminded_at).not.toBeNull();
      expect(remindThankYou([ty(6)]).body.skipped).toEqual([
        { id: ty(6), reason: 'reminded_recently' },
      ]);
    });

    it('every skip reason has a mentee of its own; Lola is slow, Ife is the 503', () => {
      const out = remindThankYou([ty(7), ty(9), ...[11, 12, 13, 14, 15, 16, 17].map(ty), ty(1)]);
      expect(out.body.sent).toEqual([]);
      expect(new Set(out.body.skipped.map((s) => s.reason))).toEqual(
        new Set([
          'reminded_recently',
          'opted_out',
          'no_contact',
          'expired',
          'send_failed',
          'send_unknown',
          'not_invited',
          'not_found',
        ]),
      );
      expect(remindThankYou([MOCK_REMIND.slow]).slow).toBe(true);
      expect(remindThankYou([ty(6), MOCK_REMIND.off])).toMatchObject({
        off: true,
        body: { sent: [] },
      });
      expect(thankYouVideo(ty(6))!.last_reminded_at).toBeNull();
    });
  });
});

import {
  MOCK_THANK_YOU,
  mockThankYouId as ty,
  resetMockThankYou,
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
  it('pages one status by offset cursor; a bad status, limit or cursor is a 422', () => {
    const first = thankYouPage('invited', '2', null)!;
    expect(first.data.map((r) => r.status)).toEqual(['invited', 'invited']);
    expect(first.next_cursor).toBe('2');
    expect(thankYouPage('invited', '2', '2')!.next_cursor).toBeNull();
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
});

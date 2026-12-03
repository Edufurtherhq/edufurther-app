import {
  MOCK_PROCESSING_MS,
  mockThankYouInvite,
  mockThankYouStart,
  mockThankYouUploaded,
  resetMockThankYou,
} from './thankYou';

afterEach(resetMockThankYou);

describe('the thank-you invite mock', () => {
  it('an unknown token is no invite (the route answers 404)', () => {
    expect(mockThankYouInvite('nope')).toBeNull();
    expect(mockThankYouStart('nope')).toBeNull();
    expect(mockThankYouUploaded('nope')).toBe(false);
  });

  it('ty-demo: invited, uploaded once the host has had a few seconds', () => {
    const t = 1_000_000;
    expect(mockThankYouStart('ty-demo')).toBe('ok');
    mockThankYouUploaded('ty-demo', t);
    expect(mockThankYouInvite('ty-demo', t + 1)?.status).toBe('invited');
    expect(mockThankYouInvite('ty-demo', t + MOCK_PROCESSING_MS)?.status).toBe('uploaded');
  });

  it('ty-demo-<suffix> is a fresh ty-demo of its own', () => {
    mockThankYouUploaded('ty-demo-a', 0);
    expect(mockThankYouInvite('ty-demo-a', MOCK_PROCESSING_MS)?.status).toBe('uploaded');
    expect(mockThankYouInvite('ty-demo-b', MOCK_PROCESSING_MS)?.status).toBe('invited');
  });

  it('ty-slow never finishes processing', () => {
    mockThankYouUploaded('ty-slow', 0);
    expect(mockThankYouInvite('ty-slow', MOCK_PROCESSING_MS * 10)?.status).toBe('invited');
  });

  it('each refusal token, and an uploaded invite refuses a second upload', () => {
    expect(mockThankYouStart('ty-taken')).toBe('taken');
    expect(mockThankYouStart('ty-limited')).toBe('limited');
    expect(mockThankYouStart('ty-hostfail')).toBe('hostfail');
    expect(mockThankYouStart('ty-down')).toBe('down');
    expect(mockThankYouStart('ty-uploaded')).toBe('taken');
  });

  it('ty-toolong and ty-failed: refused on a fresh load, cleared while a new clip processes, refused again', () => {
    for (const [token, refusal] of [
      ['ty-toolong', 'too_long'],
      ['ty-failed', 'failed'],
    ] as const) {
      expect(mockThankYouInvite(token)).toMatchObject({
        status: 'invited',
        upload_refusal: refusal,
      });
      expect(mockThankYouStart(token)).toBe('ok');
      mockThankYouUploaded(token, 0);
      expect(mockThankYouInvite(token, 1)?.upload_refusal).toBeNull();
      expect(mockThankYouInvite(token, MOCK_PROCESSING_MS)).toMatchObject({
        status: 'invited',
        upload_refusal: refusal,
      });
    }
  });

  it('every other invite has no refusal', () => {
    for (const token of ['ty-demo', 'ty-plain', 'ty-slow', 'ty-uploaded', 'ty-demo-x'])
      expect(mockThankYouInvite(token)?.upload_refusal).toBeNull();
  });

  it('ty-plain has no names and no profile link; the date is always sent', () => {
    expect(mockThankYouInvite('ty-plain')).toMatchObject({
      mentee_first_name: null,
      mentor_first_name: null,
      mentor_slug: null,
      send_by: '2026-12-20',
    });
  });
});

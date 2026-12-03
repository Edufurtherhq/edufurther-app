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

  it('ty-plain has no names, no profile link and no date', () => {
    expect(mockThankYouInvite('ty-plain')).toMatchObject({
      mentee_first_name: null,
      mentor_first_name: null,
    });
    expect(mockThankYouInvite('ty-plain')?.mentor_slug).toBeUndefined();
  });
});

import { isHttpsOrLocal } from './secureUrl';

describe('isHttpsOrLocal', () => {
  it.each(['https://x', 'http://localhost:8000', 'http://127.0.0.1'])('accepts %s', (u) => {
    expect(isHttpsOrLocal(new URL(u))).toBe(true);
  });

  it.each([
    'http://localhost.evil.com',
    'http://127.0.0.1.nip.io',
    'http://[::1]',
    'http://localhost@evil.com',
  ])('rejects %s', (u) => {
    expect(isHttpsOrLocal(new URL(u))).toBe(false);
  });
});

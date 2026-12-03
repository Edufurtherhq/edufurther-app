import { redact, redactConsoleTokens, redactText } from './redactConsole';

const JWT = 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJhYmMiLCJhdWQiOiJ2In0.c2lnbmF0dXJl';

describe('redactConsole (the Mux player logs its token)', () => {
  it('takes any JWT out of a line, nothing else', () => {
    expect(redactText(`https://stream.mux.com/abc.m3u8?token=${JWT}`)).toBe(
      'https://stream.mux.com/abc.m3u8?token=[redacted token]',
    );
    expect(redactText('Compact JWT string: ' + JWT)).toBe('Compact JWT string: [redacted token]');
    expect(redactText('plain words, an id abc123')).toBe('plain words, an id abc123');
  });

  it('copies errors and the player’s error data without it', () => {
    const e = redact(new Error(`bad ${JWT}`)) as Error;
    expect(e.message).toBe('bad [redacted token]');
    expect(e.stack).not.toContain(JWT);
    expect(redact({ type: 'networkError', url: `x?token=${JWT}`, nested: [JWT] })).toEqual({
      type: 'networkError',
      url: 'x?token=[redacted token]',
      nested: ['[redacted token]'],
    });
    const el = document.createElement('div');
    expect(redact(el)).toBe(el);
  });

  it('every console method, once per console', () => {
    const seen: unknown[][] = [];
    const fake = Object.fromEntries(
      ['log', 'info', 'warn', 'error', 'debug'].map((m) => [m, (...a: unknown[]) => seen.push(a)]),
    ) as unknown as Console;
    redactConsoleTokens(fake);
    redactConsoleTokens(fake);
    fake.warn('[mux-player] token', JWT);
    fake.error({ url: `?token=${JWT}` });
    expect(JSON.stringify(seen)).not.toContain(JWT);
    expect(seen).toHaveLength(2);
    expect(seen[0]).toEqual(['[mux-player] token', '[redacted token]']);
  });
});

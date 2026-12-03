import { isRedacting, redact, redactConsoleTokens, redactText } from './redactConsole';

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

  it('hands every argument without a token back as it was', () => {
    class HostError extends TypeError {
      code = 7;
    }
    const cause = new Error('socket closed');
    const e = new HostError('fetch failed', { cause });
    expect(redact(e)).toBe(e);
    const data = { type: 'networkError', fatal: true, nested: [1, 'two'] };
    expect(redact(data)).toBe(data);
    const list = ['a', 1, null];
    expect(redact(list)).toBe(list);
    class Loader {
      url = 'https://stream.mux.com/abc.m3u8';
    }
    const loader = new Loader();
    expect(redact(loader)).toBe(loader);
  });

  it('an error with the token keeps its class, cause and fields, without it', () => {
    class HostError extends TypeError {
      code = 7;
      url = `x?token=${JWT}`;
    }
    const cause = new Error('socket closed');
    const out = redact(new HostError(`bad ${JWT}`, { cause })) as HostError;
    expect(out).toBeInstanceOf(HostError);
    expect(out.message).toBe('bad [redacted token]');
    expect(out.cause).toBe(cause);
    expect(out.code).toBe(7);
    expect(out.url).toBe('x?token=[redacted token]');
    expect(out.stack).not.toContain(JWT);
  });

  it('other objects: their own string fields and the usual URL getters, shallow', () => {
    class Frag {
      url = `https://stream.mux.com/x.ts?token=${JWT}`;
      sn = 3;
    }
    class Xhr {
      get responseURL() {
        return `https://stream.mux.com/x.m3u8?token=${JWT}`;
      }
    }
    const frag = redact(new Frag());
    const xhr = redact(new Xhr());
    expect(JSON.stringify([frag, xhr])).not.toContain(JWT);
    expect(frag).toMatchObject({
      url: 'https://stream.mux.com/x.ts?token=[redacted token]',
      sn: 3,
    });
    expect(xhr).toMatchObject({
      responseURL: 'https://stream.mux.com/x.m3u8?token=[redacted token]',
    });
    const video = document.createElement('video');
    video.src = `https://stream.mux.com/x.m3u8?token=${JWT}`;
    expect(JSON.stringify(redact(video))).not.toContain(JWT);
  });

  it('isRedacting says whether a console is covered', () => {
    const fake = Object.fromEntries(
      ['log', 'info', 'warn', 'error', 'debug'].map((m) => [m, () => {}]),
    ) as unknown as Console;
    expect(isRedacting(fake)).toBe(false);
    redactConsoleTokens(fake);
    expect(isRedacting(fake)).toBe(true);
  });
});

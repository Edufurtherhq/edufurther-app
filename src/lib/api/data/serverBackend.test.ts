import { PROXY_SECRET_HEADER } from '@/lib/backend';
import { serverClient } from './serverBackend';

const SECRET = 's'.repeat(64);

describe('serverClient', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('EDGE_PROXY_SECRET', SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('sends the origin-lock secret and the Bearer to the real backend', () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', '');
    vi.stubEnv('BACKEND_URL', 'https://api.example.test');
    const c = serverClient('https://app.test', { token: 'tok', timeoutMs: 1000 })!;
    expect(c.mock).toBe(false);
    expect(c.headers()).toEqual({ [PROXY_SECRET_HEADER]: SECRET, Authorization: 'Bearer tok' });
  });

  it('never sends the secret to the in-app mock, even with a backend set', () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', 'mentee');
    vi.stubEnv('BACKEND_URL', 'https://api.example.test');
    const c = serverClient('https://app.test', { token: 'tok', timeoutMs: 1000 })!;
    expect(c.mock).toBe(true);
    expect(c.headers()).toEqual({ Authorization: 'Bearer tok' });
    expect(c.headers()).not.toHaveProperty(PROXY_SECRET_HEADER);
  });

  it('sends no Authorization without a token, and no secret when none is set', () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', '');
    vi.stubEnv('BACKEND_URL', 'https://api.example.test');
    expect(serverClient('', { timeoutMs: 1000 })!.headers()).toEqual({
      [PROXY_SECRET_HEADER]: SECRET,
    });
    vi.stubEnv('EDGE_PROXY_SECRET', '');
    expect(serverClient('', { token: null, timeoutMs: 1000 })!.headers()).toEqual({});
  });

  it('is null with no backend', () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', '');
    vi.stubEnv('BACKEND_URL', '');
    expect(serverClient('https://app.test', { token: 'tok', timeoutMs: 1000 })).toBeNull();
  });

  it("gives each leg a fresh deadline of the caller's timeout", () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', '');
    vi.stubEnv('BACKEND_URL', 'https://api.example.test');
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const c = serverClient('', { timeoutMs: 2500 })!;
    expect(timeout).not.toHaveBeenCalled();
    const first = c.signal();
    const second = c.signal();
    expect(timeout).toHaveBeenCalledTimes(2);
    expect(timeout).toHaveBeenNthCalledWith(1, 2500);
    expect(timeout).toHaveBeenNthCalledWith(2, 2500);
    expect(first).not.toBe(second);
  });
});

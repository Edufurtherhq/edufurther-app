import { serverGet, stubServerEnv } from './_test/serverReadHarness';
import { fetchMemberName } from './memberName';
import { readPlatformPreviewOnServer } from './platformWrapServer';
import { serverClient, serverRead } from './serverBackend';

vi.mock('openapi-fetch', async () => (await import('./_test/serverReadHarness')).openapiFetch);

/**
 * A secret the backend would refuse makes proxySecret() throw. Each server
 * read still falls back, as it did before serverClient: the header is read
 * inside the caller's try, never while the client is built.
 */
describe('a secret that fails its check', () => {
  beforeEach(() => {
    stubServerEnv();
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('EDGE_PROXY_SECRET', 'too short');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('throws only when the headers are read', () => {
    const c = serverClient('', { timeoutMs: 1000 })!;
    expect(() => c.headers()).toThrow(/EDGE_PROXY_SECRET/);
  });

  it('serverRead falls back to null', async () => {
    await expect(serverRead('', (api, init) => api.GET('/api/v1/me', init))).resolves.toBeNull();
    expect(serverGet).not.toHaveBeenCalled();
  });

  it("the Platform wrap preview reads as 'failed'", async () => {
    await expect(readPlatformPreviewOnServer(2026, '')).resolves.toEqual({ kind: 'failed' });
    expect(serverGet).not.toHaveBeenCalled();
  });

  it("the member's name is null", async () => {
    await expect(fetchMemberName('tok')).resolves.toBeNull();
    expect(serverGet).not.toHaveBeenCalled();
  });
});

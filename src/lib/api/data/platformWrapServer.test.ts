import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { readPlatformPreviewOnServer } from './platformWrapServer';

const answer = (status: number, body: unknown = null) =>
  vi.fn(
    async () =>
      new Response(body === null ? null : JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
  );

describe('readPlatformPreviewOnServer', () => {
  beforeEach(() => vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', 'mentee'));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('reads the public wrap down to its three counts', async () => {
    const wire = platformWrapFixture();
    const fetch = answer(200, wire);
    vi.stubGlobal('fetch', fetch);
    const read = await readPlatformPreviewOnServer(2026, 'https://app.test');
    expect(read).toEqual({
      kind: 'ok',
      figures: {
        mentees: wire.figures.mentees,
        mentors: wire.figures.mentors,
        minutes: wire.figures.minutes,
      },
    });
    const req = (fetch.mock.calls[0] as unknown[])[0] as Request;
    expect(req.url).toBe('https://app.test/api/mock/api/v1/wraps/public/2026');
  });

  it('the switch off (404) is `off`; any other answer or a throw is `failed`', async () => {
    vi.stubGlobal('fetch', answer(404, { detail: 'x' }));
    expect(await readPlatformPreviewOnServer(2026, 'https://app.test')).toEqual({ kind: 'off' });
    vi.stubGlobal('fetch', answer(500, { detail: 'x' }));
    expect(await readPlatformPreviewOnServer(2026, 'https://app.test')).toEqual({ kind: 'failed' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('down'))),
    );
    expect(await readPlatformPreviewOnServer(2026, 'https://app.test')).toEqual({ kind: 'failed' });
  });

  it('no backend at all is `failed`, with no call', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', '');
    vi.stubEnv('BACKEND_URL', '');
    const fetch = answer(200, {});
    vi.stubGlobal('fetch', fetch);
    expect(await readPlatformPreviewOnServer(2026, 'https://app.test')).toEqual({ kind: 'failed' });
    expect(fetch).not.toHaveBeenCalled();
  });
});

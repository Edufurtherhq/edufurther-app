// @vitest-environment node
import { POST } from './route';

const report = (page = '/explore') =>
  JSON.stringify({
    'csp-report': {
      'document-uri': `https://app.test${page}`,
      'effective-directive': 'img-src',
      'blocked-uri': 'https://other.test/a.png?token=secret',
    },
  });
const post = (body: string, type = 'application/csp-report', headers = {}) =>
  POST(
    new Request('https://app.test/api/csp-report', {
      method: 'POST',
      headers: { 'content-type': type, host: 'app.test', cookie: 'sb=secret', ...headers },
      body,
    }),
  );

const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
const fetchSpy = vi.spyOn(globalThis, 'fetch');

// Each test in a minute of its own: the limit counts by the minute.
let now = Date.UTC(2027, 0, 1);
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime((now += 3_600_000));
  warn.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('POST /api/csp-report', () => {
  it('writes one cleaned line and sends nothing on to a vendor', async () => {
    const res = await post(report('/invite/damilola-7k2x?code=secret'));
    expect(res.status).toBe(204);
    expect(warn.mock.calls).toEqual([
      [
        JSON.stringify({
          evt: 'csp_report',
          directive: 'img-src',
          blocked: 'https://other.test',
          page: '/invite/[code]',
          disposition: 'report',
        }),
      ],
    ]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('refuses any other content type (415)', async () => {
    for (const type of ['application/json', 'text/plain', 'application/csp-report-x'])
      expect((await post(report(), type)).status, type).toBe(415);
    expect(warn).not.toHaveBeenCalled();
  });

  it('refuses a body over 64 kB (413), whatever length it claims', async () => {
    const big = JSON.stringify({ 'csp-report': {}, pad: 'x'.repeat(64 * 1024) });
    expect((await post(big)).status).toBe(413);
    expect((await post(big, undefined, { 'content-length': '10' })).status).toBe(413);
    expect(warn).not.toHaveBeenCalled();
  });

  it('refuses what is no report (400)', async () => {
    expect((await post('{"hello":"world"}')).status).toBe(400);
    expect(warn).not.toHaveBeenCalled();
  });

  it('writes at most 60 lines a minute, then starts again', async () => {
    for (let i = 0; i < 70; i++) expect((await post(report())).status).toBe(204);
    expect(warn).toHaveBeenCalledTimes(60);
    vi.advanceTimersByTime(60_000);
    await post(report());
    expect(warn).toHaveBeenCalledTimes(61);
  });
});

// @vitest-environment node
// `after` needs Next's own request around it: here the test runs what it was given.
const later = vi.hoisted((): (() => unknown)[] => []);
vi.mock('next/server', () => ({ after: (fn: () => unknown) => void later.push(fn) }));
const send = vi.hoisted(() => vi.fn());
vi.mock('@/lib/vendor/errors', async (original) => ({
  ...(await original<typeof import('@/lib/vendor/errors')>()),
  reportCspReports: send,
}));

import { POST } from './route';

const report = (page = '/explore', over: Record<string, unknown> = {}) =>
  JSON.stringify({
    'csp-report': {
      'document-uri': `https://app.test${page}`,
      'effective-directive': 'img-src',
      'blocked-uri': 'https://other.test/a.png?token=secret',
      ...over,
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
/** Every report handed to Sentry so far, once what waited for the response has run. */
const sent = () => {
  for (const fn of later.splice(0)) fn();
  return send.mock.calls.flatMap(([reports]) => reports as unknown[]);
};

// Each test in hours of its own (one test waits for the next hour): the limits count by the minute and the hour.
let now = Date.UTC(2027, 0, 1);
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime((now += 7_200_000));
  warn.mockClear();
  send.mockReset();
  later.length = 0;
});
afterEach(() => vi.useRealTimers());

describe('POST /api/csp-report', () => {
  it('writes one cleaned line, and hands Sentry the same cleaned report after answering', async () => {
    const res = await post(
      report('/invite/damilola-7k2x?code=secret', {
        'script-sample': 'secret',
        referrer: 'secret',
      }),
    );
    expect(res.status).toBe(204);
    const cleaned = {
      directive: 'img-src',
      blocked: 'https://other.test',
      page: '/invite/[code]',
      disposition: 'report',
    };
    expect(warn.mock.calls).toEqual([[JSON.stringify({ evt: 'csp_report', ...cleaned })]]);
    expect(send).not.toHaveBeenCalled();
    expect(sent()).toEqual([cleaned]);
  });

  it('sends the same report once an hour, whatever line or id it came from', async () => {
    await post(report('/sessions/one', { 'line-number': 1 }));
    await post(report('/sessions/two', { 'line-number': 2 }));
    expect(sent()).toHaveLength(1);
    await post(report('/sessions/one', { disposition: 'enforce' }));
    expect(sent()).toHaveLength(2);
    vi.advanceTimersByTime(3_600_000);
    await post(report('/sessions/one'));
    expect(sent()).toHaveLength(3);
    expect(warn).toHaveBeenCalledTimes(4);
  });

  it('sends at most ten different reports an hour, and still logs the rest', async () => {
    for (let i = 0; i < 15; i++)
      expect((await post(report('/explore', { 'blocked-uri': `https://s${i}.test` }))).status).toBe(
        204,
      );
    expect(sent()).toHaveLength(10);
    expect(warn).toHaveBeenCalledTimes(15);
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

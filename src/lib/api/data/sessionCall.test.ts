import { reportCall, requestCallToken } from './sessionCall';

const post = vi.fn();
vi.mock('./http', () => ({ api: { POST: (...a: unknown[]) => post(...a) } }));
const previewing = { on: false };
vi.mock('./previewStore', () => ({ isPreviewing: () => previewing.on }));

const TOKEN = 'eyJ-secret-meeting-token';
const reply = (status: number, body?: unknown) => ({
  data: status === 200 ? body : undefined,
  error: status === 200 ? undefined : body,
  response: { ok: status >= 200 && status < 300, status } as Response,
});

beforeEach(() => {
  post.mockReset();
  previewing.on = false;
});

describe('requestCallToken', () => {
  it('POSTs call-token with no body and hands back the room and token', async () => {
    post.mockResolvedValue(
      reply(200, { room_url: 'https://ef.daily.co/r', meeting_token: TOKEN, expires_at: 'x' }),
    );
    expect(await requestCallToken('s1')).toEqual({
      ok: true,
      roomUrl: 'https://ef.daily.co/r',
      token: TOKEN,
    });
    const [path, init] = post.mock.calls[0]!;
    expect(path).toBe('/api/v1/sessions/{session_id}/call-token');
    expect(init.params).toEqual({ path: { session_id: 's1' } });
    expect(init.body).toBeUndefined();
  });

  it.each([
    [409, { type: 'https://api.test/problems/room-not-open' }, 'room_not_open'],
    [409, { type: '/problems/join-window-closed' }, 'join_window_closed'],
    [409, { type: '/problems/not-daily' }, 'not_daily'],
    [409, { title: 'Conflict' }, 'failed'],
    [404, {}, 'not_found'],
    [403, {}, 'not_found'],
    [500, {}, 'failed'],
  ])('%i %o → %s', async (status, body, problem) => {
    post.mockResolvedValue(reply(status, body));
    expect(await requestCallToken('s1')).toEqual({ ok: false, problem });
  });

  it('a network error is failed, and nothing about it is logged', async () => {
    const spies = (['log', 'info', 'warn', 'error'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    post.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await requestCallToken('s1')).toEqual({ ok: false, problem: 'failed' });
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });

  it('a 200 without a token is failed, not a call with nothing to join', async () => {
    post.mockResolvedValue(reply(200, { room_url: 'https://ef.daily.co/r' }));
    expect(await requestCallToken('s1')).toEqual({ ok: false, problem: 'failed' });
  });
});

describe('reportCall', () => {
  it('POSTs the outcome and our reason code', () => {
    post.mockResolvedValue(reply(204));
    reportCall('s1', { outcome: 'join_error', type: 'cam_in_use' });
    reportCall('s1', { outcome: 'joined' });
    expect(post.mock.calls.map((c) => [c[0], c[1].body])).toEqual([
      ['/api/v1/sessions/{session_id}/call-report', { outcome: 'join_error', type: 'cam_in_use' }],
      ['/api/v1/sessions/{session_id}/call-report', { outcome: 'joined' }],
    ]);
  });

  it('keepalive: the leave report outlives the page', () => {
    post.mockResolvedValue(reply(204));
    reportCall('s1', { outcome: 'left' }, { keepalive: true });
    reportCall('s1', { outcome: 'joined' });
    expect(post.mock.calls[0]![1]).toMatchObject({ body: { outcome: 'left' }, keepalive: true });
    expect(post.mock.calls[1]![1]).not.toHaveProperty('keepalive');
  });

  it('a failure is swallowed: nothing throws, nothing is unhandled', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    post.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(() => reportCall('s1', { outcome: 'left' })).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it('sends nothing in a preview: nobody pressed anything', () => {
    previewing.on = true;
    reportCall('s1', { outcome: 'joined' });
    expect(post).not.toHaveBeenCalled();
  });
});

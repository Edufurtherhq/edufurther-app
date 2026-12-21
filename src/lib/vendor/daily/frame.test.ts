import type { CallSignal } from './index';

/** A fake daily-js call object: records handlers, so a test fires Daily's events. */
const fake = vi.hoisted(() => {
  type Handler = (e?: unknown) => void;
  const make = () => {
    const handlers = new Map<string, Handler>();
    const iframe = document.createElement('iframe');
    let destroyed = false;
    const call = {
      handlers,
      iframe: () => iframe,
      on(event: string, h: Handler) {
        handlers.set(event, h);
        return call;
      },
      fire: (event: string, e?: unknown) => handlers.get(event)?.(e),
      join: vi.fn(async () => {}),
      isDestroyed: () => destroyed,
      destroy: vi.fn(async () => {
        // Daily fires left-meeting as it tears down: it must reach nobody.
        call.fire('left-meeting');
        destroyed = true;
      }),
    };
    return call;
  };
  return { make, last: null as ReturnType<typeof make> | null };
});

vi.mock('@daily-co/daily-js', () => ({
  default: {
    supportedBrowser: () => ({ supported: true }),
    createFrame: vi.fn(() => (fake.last = fake.make())),
  },
}));

import Daily from '@daily-co/daily-js';
import { daily } from './frame';

function open() {
  const parent = document.createElement('div');
  const f = daily.create(parent);
  const got: CallSignal[] = [];
  f.on((s) => got.push(s));
  return { f, got, call: fake.last! };
}

describe('the Daily frame', () => {
  it('fills the parent and names the iframe from our copy', () => {
    const { call } = open();
    expect(vi.mocked(Daily.createFrame)).toHaveBeenCalledWith(
      expect.any(HTMLDivElement),
      expect.objectContaining({ showLeaveButton: true }),
    );
    expect(call.iframe().getAttribute('title')).toBe('Video call');
  });

  it('camera-error: who blocked it picks the reason', () => {
    const { call, got } = open();
    call.fire('camera-error', { error: { type: 'permissions', blockedBy: 'browser', msg: 'x' } });
    call.fire('camera-error', { error: { type: 'permissions', blockedBy: 'user', msg: 'x' } });
    call.fire('camera-error', { error: { type: 'cam-in-use', msg: 'x' } });
    expect(got).toEqual([
      { kind: 'failed', reason: 'cam_blocked_os', camera: true },
      { kind: 'failed', reason: 'cam_blocked_site', camera: true },
      { kind: 'failed', reason: 'cam_in_use', camera: true },
    ]);
  });

  it('an event with no error object is a join error, never a throw', () => {
    const { call, got } = open();
    call.fire('camera-error', {});
    call.fire('camera-error');
    call.fire('error', {});
    expect(got).toEqual([
      { kind: 'failed', reason: 'join_error', camera: true },
      { kind: 'failed', reason: 'join_error', camera: true },
      { kind: 'failed', reason: 'join_error' },
    ]);
  });

  it('error: not valid yet is not open; the rest by their reason, never Daily’s text', () => {
    const { call, got } = open();
    call.fire('error', { errorMsg: 'secret text', error: { type: 'nbf-room', msg: 'x' } });
    call.fire('error', { error: { type: 'nbf-token', msg: 'x' } });
    call.fire('error', { error: { type: 'connection-error', msg: 'x' } });
    call.fire('error', { error: { type: 'exp-token', msg: 'x' } });
    expect(got).toEqual([
      { kind: 'not_open' },
      { kind: 'not_open' },
      { kind: 'failed', reason: 'load_failed' },
      { kind: 'failed', reason: 'closed' },
    ]);
  });

  it('a failed load attempt is a retry, not a failure', () => {
    const { call, got } = open();
    call.fire('load-attempt-failed', { errorMsg: 'x' });
    expect(got).toEqual([{ kind: 'load_retry' }]);
  });

  it('forwards the lifecycle as our signals', () => {
    const { call, got } = open();
    call.fire('loaded');
    call.fire('started-camera');
    call.fire('joined-meeting', { participants: {} });
    call.fire('left-meeting');
    expect(got.map((s) => s.kind)).toEqual(['loaded', 'camera_started', 'joined', 'left']);
  });

  it('join hands the room and token straight to Daily', async () => {
    const { f, call } = open();
    await f.join('https://ef.daily.co/r', 'tok');
    expect(call.join).toHaveBeenCalledWith({ url: 'https://ef.daily.co/r', token: 'tok' });
  });

  it('destroy stops listening first, so its own left-meeting reaches nobody', async () => {
    const { f, got, call } = open();
    await f.destroy();
    expect(call.destroy).toHaveBeenCalledTimes(1);
    expect(got).toEqual([]);
    // Already destroyed: not destroyed again.
    await f.destroy();
    expect(call.destroy).toHaveBeenCalledTimes(1);
  });
});

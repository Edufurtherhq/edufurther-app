import { cameraReason, fatalReason, notOpenYet, outcomeFor } from './reasons';
import { CALL_REASONS } from '@/types/sessionCall';

describe('cameraReason: every Daily camera-error type', () => {
  it.each([
    [{ type: 'permissions', blockedBy: 'user' }, 'cam_blocked_site'],
    [{ type: 'permissions', blockedBy: 'browser' }, 'cam_blocked_os'],
    [{ type: 'permissions' }, 'cam_blocked_site'],
    [{ type: 'cam-in-use' }, 'cam_in_use'],
    [{ type: 'mic-in-use' }, 'cam_in_use'],
    [{ type: 'cam-mic-in-use' }, 'cam_in_use'],
    [{ type: 'not-found' }, 'cam_not_found'],
    [{ type: 'undefined-mediadevices' }, 'browser_unsupported'],
    [{ type: 'constraints' }, 'join_error'],
    [{ type: 'unknown' }, 'join_error'],
  ] as const)('%o → %s', (e, reason) => {
    expect(cameraReason(e)).toBe(reason);
  });
});

describe('fatalReason: every Daily fatal error type', () => {
  it.each([
    ['connection-error', 'load_failed'],
    ['exp-token', 'closed'],
    ['exp-room', 'closed'],
    ['nbf-room', 'join_error'],
    ['nbf-token', 'join_error'],
    ['no-room', 'join_error'],
    ['meeting-full', 'join_error'],
    ['end-of-life', 'join_error'],
    ['not-allowed', 'join_error'],
    ['ejected', 'join_error'],
    [undefined, 'join_error'],
  ] as const)('%s → %s', (type, reason) => {
    expect(fatalReason(type)).toBe(reason);
  });
});

describe('notOpenYet: a room or token not valid yet is call-token’s room-not-open', () => {
  it.each([
    ['nbf-room', true],
    ['nbf-token', true],
    ['exp-room', false],
    ['ejected', false],
    ['connection-error', false],
    [undefined, false],
  ] as const)('%s → %s', (type, notOpen) => {
    expect(notOpenYet(type)).toBe(notOpen);
  });
});

describe('outcomeFor', () => {
  it('only a load failure is its own outcome; every other reason is a join error', () => {
    for (const r of CALL_REASONS)
      expect(outcomeFor(r)).toBe(r === 'load_failed' ? 'load_failed' : 'join_error');
  });
});

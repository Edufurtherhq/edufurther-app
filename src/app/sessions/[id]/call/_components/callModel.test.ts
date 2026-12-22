import { TROUBLE_COPY } from '@/lib/copy/session';
import { callMessage } from './callModel';

const ctx = { sessionId: 'b1', otherFirst: 'Amara', closedNote: null };
const failed = (reason: 'load_failed' | 'join_error' | 'browser_unsupported' | 'cam_in_use') =>
  ({ kind: 'failed', reason }) as const;

describe('callMessage: Google Meet when the call won’t open (decision 392)', () => {
  it('offers the move under Try again only when someone can’t get in', () => {
    for (const reason of ['load_failed', 'join_error'] as const) {
      expect(callMessage(failed(reason), { ...ctx, canMove: true })).toMatchObject({
        retry: true,
        offer: 'moveLink',
      });
      expect(callMessage(failed(reason), ctx)?.offer).toBeUndefined();
    }
    expect(callMessage(failed('cam_in_use'), { ...ctx, canMove: true })?.offer).toBeUndefined();
  });

  it('a browser that can’t run the call: the move is the main button', () => {
    expect(callMessage(failed('browser_unsupported'), { ...ctx, canMove: true })).toMatchObject({
      body: TROUBLE_COPY.browserBody,
      offer: 'move',
    });
  });

  it('once moved, whatever the frame was doing: Join on Google Meet', () => {
    const why = TROUBLE_COPY.moved.why(null, 'Amara');
    expect(callMessage({ kind: 'starting' }, { ...ctx, moved: why })).toEqual({
      icon: 'swap_horiz',
      title: 'This session moved to Google Meet',
      body: TROUBLE_COPY.moved.callBody(why),
      offer: 'joinMeet',
    });
  });
});

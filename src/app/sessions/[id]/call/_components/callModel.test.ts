import { TROUBLE_COPY } from '@/lib/copy/session';
import { sessionRoom, at } from '../../_components/sessionJoin.harness';
import { callHeader, callMessage } from './callModel';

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

describe('callHeader: the pill and the line from the session’s phase (QA D2, D3)', () => {
  const b = sessionRoom().booking;
  const head = (phase: Parameters<typeof callHeader>[1], hhmmss: string) =>
    callHeader(b, phase, at(hhmmss), 'Africa/Lagos');

  it('before the start: Upcoming or Starting soon, and when it starts', () => {
    expect(head('upcoming', '16:26:00')).toEqual({
      status: { tone: 'blue', label: 'Upcoming' },
      line: 'Starts at 6:00 pm',
      phone: 'Starts at 6:00 pm',
    });
    expect(head('soon', '16:56:00').status?.label).toBe('Starting soon');
  });

  it('while it runs: Live now, when it ends and the minutes left', () => {
    expect(head('ongoing', '17:05:00')).toEqual({
      status: { tone: 'green', label: 'Live now', live: true },
      line: 'Ends 6:30 pm · 25 min left',
      phone: '25 min left',
    });
    expect(head('closed', '17:20:00').line).toBe('Ends 6:30 pm · 10 min left');
  });

  it('after the end, in the rejoin grace: Ended, never "0 min left"', () => {
    for (const phase of ['settling', 'completed', 'missed'] as const)
      expect(head(phase, '17:40:00')).toEqual({
        status: { tone: 'neutral', label: 'Ended' },
        line: 'Ended at 6:30 pm · You can still rejoin for a short while.',
        phone: 'Ended',
      });
  });

  it('a status the page doesn’t draw: no pill and no line', () => {
    expect(head('elsewhere', '17:05:00')).toEqual({ status: null, line: '', phone: '' });
  });
});

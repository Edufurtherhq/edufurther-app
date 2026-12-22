import type { IconName } from '@/components/atoms/Icon/iconNames';
import { CALL_COPY, minLeft, TROUBLE_COPY } from '@/lib/copy/session';
import type { CallReason } from '@/types/sessionCall';
import type { Booking } from '@/types/booking';
import { formatTime } from '@/lib/utils/format';
import { minutesLeft, type SessionPhase } from '@/lib/utils/sessionPhase';
import { callStatus } from '../../_components/lobbyModel';
import type { CallStage } from './useDailyCall';

/** Our message over the call area (Session Join.dc.html `CM`), or none while Daily shows. */
export type CallMessageView = {
  /** `alert` for a failure; starting and permission are said by the page's LiveRegion. */
  role?: 'alert';
  spinner?: boolean;
  icon?: IconName;
  title: string;
  body?: string;
  /** Try again: a fresh token and a new frame. */
  retry?: boolean;
  /** "Back to the session": joining has closed. */
  back?: { href: string; label: string };
  /**
   * Google Meet (decision 392): `move` as the main button (the browser can't
   * run the call), `moveLink` under Try again (the call didn't load), or
   * `joinMeet` once the session has moved.
   */
  offer?: 'move' | 'moveLink' | 'joinMeet';
};

type Ctx = {
  sessionId: string;
  /** The other person's first name, for the permission line. */
  otherFirst: string;
  /** "Joining closed at 6:15 pm, 15 minutes after the start.", or null on an older row. */
  closedNote: string | null;
  /** A move to Google Meet is on offer: someone's call isn't opening (`entry_trouble`). */
  canMove?: boolean;
  /** The session has moved to Google Meet: why, in words (TROUBLE_COPY.moved.why). */
  moved?: string | null;
};

const C = CALL_COPY;

const FAILURE: Record<Exclude<CallReason, 'closed'>, Omit<CallMessageView, 'role'>> = {
  cam_blocked_site: { icon: 'videocam_off', ...C.blocked, retry: true },
  cam_blocked_os: { icon: 'videocam_off', ...C.blocked, retry: true },
  cam_in_use: { icon: 'no_photography', ...C.inUse, retry: true },
  cam_not_found: { icon: 'mic_off', ...C.notFound, retry: true },
  load_failed: { icon: 'wifi_off', ...C.failed, retry: true },
  join_error: { icon: 'error', ...C.joinError, retry: true },
  browser_unsupported: { icon: 'public_off', ...C.browser },
};

export function callMessage(stage: CallStage, ctx: Ctx): CallMessageView | null {
  // Moved: whatever the frame was doing, it has gone (decision 392).
  if (ctx.moved)
    return {
      icon: 'swap_horiz',
      title: TROUBLE_COPY.moved.callTitle,
      body: TROUBLE_COPY.moved.callBody(ctx.moved),
      offer: 'joinMeet',
    };
  switch (stage.kind) {
    case 'starting':
      return { spinner: true, title: C.connecting.title };
    case 'permission':
      return {
        icon: 'videocam',
        title: C.permission.title,
        body: C.permission.body(ctx.otherFirst),
      };
    case 'failed':
      if (stage.reason === 'closed')
        return {
          role: 'alert',
          icon: 'schedule',
          title: C.closed.title,
          body: ctx.closedNote ?? C.closed.fallback,
          back: { href: `/sessions/${encodeURIComponent(ctx.sessionId)}`, label: C.closed.back },
        };
      if (ctx.canMove && stage.reason === 'browser_unsupported')
        return {
          role: 'alert',
          ...FAILURE.browser_unsupported,
          body: TROUBLE_COPY.browserBody,
          offer: 'move',
        };
      // The call itself didn't open (it loaded nothing, or Daily refused the
      // join): Try again stays first, and Google Meet is the way round it.
      if (ctx.canMove && (stage.reason === 'load_failed' || stage.reason === 'join_error'))
        return { role: 'alert', ...FAILURE[stage.reason], offer: 'moveLink' };
      return { role: 'alert', ...FAILURE[stage.reason] };
    default:
      return null;
  }
}

/**
 * The call's header, from the session's phase (QA D2, D3): the session page's
 * own pill (`callStatus`), and the line beside it. Before the start, when it
 * starts; while it runs, when it ends and the minutes left; after the end,
 * that it ended and rejoining stays open a while (the backend's grace). `phone`:
 * the shorter line under the other person's name.
 */
export type CallHeader = {
  status: ReturnType<typeof callStatus>;
  line: string;
  phone: string;
};

export function callHeader(
  b: Pick<Booking, 'startsAt' | 'endsAt'>,
  phase: SessionPhase,
  now: Date,
  timeZone: string,
): CallHeader {
  const status = callStatus(phase);
  // A status this page doesn't draw (canceled, pending): no claim about the time.
  if (!status) return { status, line: '', phone: '' };
  const H = CALL_COPY.header;
  if (phase === 'upcoming' || phase === 'soon') {
    const line = H.starts(formatTime(b.startsAt, timeZone));
    return { status, line, phone: line };
  }
  if (phase === 'ongoing' || phase === 'closed') {
    const left = minutesLeft(b, now);
    return { status, line: H.ends(formatTime(b.endsAt, timeZone), left), phone: minLeft(left) };
  }
  return {
    status,
    line: H.ended(formatTime(b.endsAt, timeZone)),
    phone: status.label,
  };
}

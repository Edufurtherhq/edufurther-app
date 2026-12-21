import type { IconName } from '@/components/atoms/Icon/iconNames';
import { CALL_COPY } from '@/lib/copy/session';
import type { CallReason } from '@/types/sessionCall';
import type { CallStage } from './useDailyCall';

/** Our message over the call area (Session Join.dc.html `CM`), or none while Daily shows. */
export type CallMessageView = {
  /** `alert` for a failure, `status` while starting. */
  role: 'alert' | 'status';
  spinner?: boolean;
  icon?: IconName;
  title: string;
  body?: string;
  /** Try again: a fresh token and a new frame. */
  retry?: boolean;
  /** "Back to the session": joining has closed. */
  back?: { href: string; label: string };
};

type Ctx = {
  sessionId: string;
  /** The other person's first name, for the permission line. */
  otherFirst: string;
  /** "Joining closed at 6:15 pm, 15 minutes after the start.", or null on an older row. */
  closedNote: string | null;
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
  switch (stage.kind) {
    case 'starting':
      return { role: 'status', spinner: true, title: C.connecting.title };
    case 'permission':
      return {
        role: 'status',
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
      return { role: 'alert', ...FAILURE[stage.reason] };
    default:
      return null;
  }
}

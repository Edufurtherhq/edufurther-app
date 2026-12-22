'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { track } from '@/lib/analytics/track';
import { reportCall, requestCallToken, type CallTokenProblem } from '@/lib/api/data/sessionCall';
import { loadDaily, outcomeFor, type CallFrame, type CallSignal } from '@/lib/vendor/daily';
import { reportError } from '@/lib/vendor/errors';
import type { CallReason } from '@/types/sessionCall';

/** Where the call is, as the page draws it. */
export type CallStage =
  /** Loading Daily, asking for the token, loading the frame. */
  | { kind: 'starting' }
  /** The frame is up, the camera isn't yet: the browser is asking. */
  | { kind: 'permission' }
  /** Daily's own screen shows (its prejoin, or the call). */
  | { kind: 'call' }
  | { kind: 'failed'; reason: CallReason }
  /** Not one of theirs: the page's not-found. */
  | { kind: 'notFound' }
  /** Not this page's to show (not open, not on Daily): back to the session page. */
  | { kind: 'away'; to: string }
  /** `at`: when they left, for "Left at 6:14 pm". */
  | { kind: 'left'; at: string };

/** How long the frame may wait for the camera before we say the browser is asking. */
export const PERMISSION_DELAY_MS = 1000;

/**
 * How long, once the frame has loaded, our message may cover it with neither
 * a camera nor a join: then it steps aside (track only), so Daily's own
 * prejoin, which may be asking for something we can't see, is never stuck
 * behind it.
 */
export const UNBLOCK_DELAY_MS = 12_000;

/**
 * How long the frame may take to load before we say the call didn't load.
 * daily-js keeps trying its addresses for about two minutes on a blocked or
 * very slow network; nobody should watch "Starting your call…" that long
 * (staging QA, 22 Dec). Try again or Google Meet is the better offer by then.
 */
export const LOAD_TIMEOUT_MS = 30_000;

/** What Sentry sees: the reason code only, never Daily's text. */
class SessionCallError extends Error {
  constructor(reason: CallReason) {
    super(`Call did not start: ${reason}`);
    this.name = 'SessionCallError';
  }
}

function awayFor(sessionId: string, problem: CallTokenProblem): CallStage {
  const page = `/sessions/${encodeURIComponent(sessionId)}`;
  switch (problem) {
    case 'not_found':
      return { kind: 'notFound' };
    case 'join_window_closed':
      return { kind: 'failed', reason: 'closed' };
    // The session page says it in its own words (`?enter=notopen`), or shows the right Join.
    case 'room_not_open':
      return { kind: 'away', to: `${page}?enter=notopen` };
    case 'not_daily':
      return { kind: 'away', to: page };
    case 'failed':
      return { kind: 'failed', reason: 'load_failed' };
  }
}

/** One attempt's outcomes, so each is reported once. */
type Sent = {
  joined: boolean;
  /** 'camera' still lets a later join or camera start through (Prebuilt may let them in without one); 'fatal' ends the attempt. */
  failed: 'camera' | 'fatal' | null;
  /** `left` reported (or Leave call pressed). */
  left: boolean;
  /** The "You left the call" stage is showing. */
  out: boolean;
};

/**
 * The Daily frame for one session (ADR 0016). It lives in a ref and is made
 * again only by `restart` (Try again, Rejoin) or a new session id: the room
 * poll re-rendering the page never touches it. Destroyed on unmount.
 *
 * Reports each attempt's outcome once: joined, the failure with its reason
 * (call-report, analytics, Sentry), and left. Once they have joined, the call
 * ending any way (Daily's Leave, a fatal error, the page going) is `left`,
 * never a join failure. The token goes from `requestCallToken` to `join` and
 * nowhere else.
 */
export function useDailyCall({
  sessionId,
  ready,
  container,
}: {
  sessionId: string;
  /** The session has loaded and is on EduFurther video. */
  ready: boolean;
  /** Where the frame goes: rendered whenever the call view shows. */
  container: RefObject<HTMLDivElement | null>;
}) {
  const [stage, setStage] = useState<CallStage>({ kind: 'starting' });
  const [attempt, setAttempt] = useState(0);
  const [joined, setJoined] = useState(false);
  const frame = useRef<CallFrame | null>(null);
  // The last frame's destroy: daily-js allows one frame at a time, so the next waits for it.
  const destroying = useRef<Promise<void>>(Promise.resolve());
  const sent = useRef<Sent>({ joined: false, failed: null, left: false, out: false });

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let unblock: ReturnType<typeof setTimeout> | undefined;
    let loadTimer: ReturnType<typeof setTimeout> | undefined;
    const abort = new AbortController();
    // This attempt's own object: a late signal never reads the next attempt's.
    const s: Sent = { joined: false, failed: null, left: false, out: false };
    sent.current = s;

    const stopTimers = () => {
      clearTimeout(timer);
      clearTimeout(unblock);
      clearTimeout(loadTimer);
    };

    const dropFrame = () => {
      const f = frame.current;
      frame.current = null;
      if (f) destroying.current = f.destroy().catch(() => {});
    };

    /** `left`, once, and only after a join. `keepalive`: the page is going. */
    const reportLeft = (keepalive = false) => {
      if (!s.joined || s.left) return;
      s.left = true;
      reportCall(sessionId, { outcome: 'left' }, { keepalive });
    };

    /** Out of the call (Daily's Leave, or the call dropping): "You left the call", with Rejoin. */
    const leftCall = () => {
      if (s.out) return;
      s.out = true;
      stopTimers();
      setJoined(false);
      reportLeft();
      setStage({ kind: 'left', at: new Date().toISOString() });
      dropFrame();
    };

    const fail = (reason: CallReason, report = true, camera = false) => {
      // A fatal error may follow a camera one; nothing follows a fatal one.
      if (cancelled || s.failed === 'fatal' || s.left || s.out) return;
      if (camera && s.failed === 'camera') return;
      s.failed = camera ? 'camera' : 'fatal';
      stopTimers();
      setStage({ kind: 'failed', reason });
      track('session_call_error', { session_id: sessionId, type: reason });
      if (!report) return;
      reportCall(sessionId, { outcome: outcomeFor(reason), type: reason });
      void reportError(new SessionCallError(reason));
    };

    const onSignal = (sig: CallSignal) => {
      if (cancelled) return;
      // After a fatal failure only a leave still counts.
      if (s.failed === 'fatal' && sig.kind !== 'left') return;
      switch (sig.kind) {
        case 'loaded':
          stopTimers();
          timer = setTimeout(
            () => setStage((st) => (st.kind === 'starting' ? { kind: 'permission' } : st)),
            PERMISSION_DELAY_MS,
          );
          unblock = setTimeout(() => {
            if (s.failed || s.out) return;
            setStage((st) =>
              st.kind === 'starting' || st.kind === 'permission' ? { kind: 'call' } : st,
            );
            track('session_call_unblocked', { session_id: sessionId });
          }, UNBLOCK_DELAY_MS);
          return;
        case 'load_retry':
          // daily-js tries the next address; only the last failure is fatal.
          track('session_call_load_retry', { session_id: sessionId });
          return;
        case 'camera_started':
          stopTimers();
          s.failed = null;
          setStage({ kind: 'call' });
          return;
        case 'joined':
          stopTimers();
          s.failed = null;
          setStage({ kind: 'call' });
          setJoined(true);
          if (!s.joined) {
            s.joined = true;
            reportCall(sessionId, { outcome: 'joined' });
            track('session_call_joined', { session_id: sessionId });
          }
          return;
        case 'left':
          // Never in, and the attempt already failed: its message stays.
          if (s.failed === 'fatal' && !s.joined) return;
          leftCall();
          return;
        case 'not_open':
          if (s.joined) {
            leftCall();
            return;
          }
          if (s.out) return;
          // As call-token's room-not-open: the session page says it in its own words.
          s.failed = 'fatal';
          stopTimers();
          setStage(awayFor(sessionId, 'room_not_open'));
          return;
        case 'failed':
          if (s.joined) {
            // In the call already: a camera problem is Prebuilt's to show
            // (only counted); a fatal one means the call dropped, so they left.
            if (sig.camera)
              track('session_call_error', { session_id: sessionId, type: sig.reason });
            else leftCall();
            return;
          }
          fail(sig.reason, true, !!sig.camera);
          return;
      }
    };

    // The tab closing or navigating away: still counted as leaving.
    const onPageHide = () => reportLeft(true);
    window.addEventListener('pagehide', onPageHide);

    void (async () => {
      let api;
      try {
        api = await loadDaily();
      } catch {
        fail('load_failed');
        return;
      }
      if (cancelled) return;
      if (!api.supported()) {
        fail('browser_unsupported');
        return;
      }
      const token = await requestCallToken(sessionId, abort.signal);
      if (cancelled) return;
      if (!token.ok) {
        const next = awayFor(sessionId, token.problem);
        // A refusal is the server's own answer: counted, not reported back to it.
        if (next.kind === 'failed') fail(next.reason, false);
        else setStage(next);
        return;
      }
      await destroying.current;
      if (cancelled) return;
      const parent = container.current;
      if (!parent) return;
      try {
        const f = api.create(parent);
        frame.current = f;
        f.on(onSignal);
        // Never loaded in time: stop Daily's retries and say so. `loaded` clears it.
        loadTimer = setTimeout(() => {
          if (cancelled || s.failed || s.out || s.joined) return;
          track('session_call_load_timeout', { session_id: sessionId });
          fail('load_failed');
          dropFrame();
        }, LOAD_TIMEOUT_MS);
        f.join(token.roomUrl, token.token).catch(() => {
          if (!s.joined) fail('load_failed');
        });
      } catch {
        // A synchronous throw (daily-js: "Duplicate DailyIframe instances are
        // not allowed") must not leave the page on Starting.
        fail('load_failed');
      }
    })();

    return () => {
      cancelled = true;
      abort.abort();
      stopTimers();
      window.removeEventListener('pagehide', onPageHide);
      // Unmount, a new session, or the session no longer on Daily: they're out of the call.
      reportLeft(true);
      setJoined(false);
      dropFrame();
    };
  }, [sessionId, ready, attempt, container]);

  /** Try again and Rejoin: a fresh token and a new frame. */
  const restart = useCallback(() => {
    setJoined(false);
    setStage({ kind: 'starting' });
    setAttempt((n) => n + 1);
  }, []);

  /** Leave call (Go to Bookings): counted as leaving, then the page navigates. */
  const leave = useCallback(() => {
    if (sent.current.joined && !sent.current.left) {
      sent.current.left = true;
      reportCall(sessionId, { outcome: 'left' });
    }
  }, [sessionId]);

  return { stage, joined, restart, leave };
}

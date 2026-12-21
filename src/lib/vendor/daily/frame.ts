import Daily from '@daily-co/daily-js';
import type { DailyCall } from '@daily-co/daily-js';
import { CALL_COPY } from '@/lib/copy/session';
import { cameraReason, fatalReason, notOpenYet } from './reasons';
import type { CallFrame, CallSignal, DailyApi } from './index';

/**
 * The only file that imports daily-js (vendorSeams). Loaded by `loadDaily`'s
 * dynamic import, so only the call page's bundle carries it.
 */

const FRAME_OPTIONS = {
  // Fills the call area our page draws around it.
  iframeStyle: { width: '100%', height: '100%', border: '0', display: 'block' },
  showLeaveButton: true,
  showFullscreenButton: true,
};

function frame(call: DailyCall): CallFrame {
  const listeners = new Set<(s: CallSignal) => void>();
  const emit = (s: CallSignal) => listeners.forEach((l) => l(s));
  // Each handler forwards our signal only: never Daily's event object, which
  // can carry the room URL and error text.
  call
    .on('loaded', () => emit({ kind: 'loaded' }))
    .on('started-camera', () => emit({ kind: 'camera_started' }))
    .on('joined-meeting', () => emit({ kind: 'joined' }))
    .on('left-meeting', () => emit({ kind: 'left' }))
    // One attempt of several (daily-js tries each candidate URL in turn); the
    // last one's failure arrives as a fatal `error` (connection-error).
    .on('load-attempt-failed', () => emit({ kind: 'load_retry' }))
    .on('camera-error', (e) => {
      const err = e?.error;
      const blockedBy = err && 'blockedBy' in err ? err.blockedBy : undefined;
      emit({
        kind: 'failed',
        reason: err ? cameraReason({ type: err.type, blockedBy }) : 'join_error',
        camera: true,
      });
    })
    .on('error', (e) => {
      const type = e?.error?.type;
      emit(notOpenYet(type) ? { kind: 'not_open' } : { kind: 'failed', reason: fatalReason(type) });
    });
  // The page names the frame for screen readers (the design's "Video call").
  call.iframe()?.setAttribute('title', CALL_COPY.frame);
  return {
    on: (listener) => {
      listeners.add(listener);
    },
    join: async (url, token) => {
      await call.join({ url, token });
    },
    destroy: async () => {
      listeners.clear();
      if (!call.isDestroyed()) await call.destroy();
    },
  };
}

export const daily: DailyApi = {
  supported: () => Daily.supportedBrowser().supported,
  create: (parent) => frame(Daily.createFrame(parent, FRAME_OPTIONS)),
};

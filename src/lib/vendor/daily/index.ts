import type { CallReason } from '@/types/sessionCall';

/**
 * Daily (EduFurther video) enters the app here, and only on the call page
 * (ADR 0016). `loadDaily` imports the SDK on demand, so no other page's
 * bundle includes it. The page sees our signals, never Daily's events.
 *
 * The meeting token is handed straight to `join`: nothing here stores,
 * logs or forwards it.
 */

export type CallSignal =
  | { kind: 'loaded' }
  | { kind: 'camera_started' }
  | { kind: 'joined' }
  | { kind: 'left' }
  /** One of Daily's load attempts failed; it tries the next. Not a failure yet. */
  | { kind: 'load_retry' }
  /** The room or token isn't valid yet (nbf-room, nbf-token): call-token's room-not-open. */
  | { kind: 'not_open' }
  /** `camera`: a camera or mic problem (Prebuilt may still let them in). */
  | { kind: 'failed'; reason: CallReason; camera?: boolean };

export type CallFrame = {
  on(listener: (signal: CallSignal) => void): void;
  join(roomUrl: string, token: string): Promise<void>;
  /** Stops listening first, so a destroy never reads as the person leaving. */
  destroy(): Promise<void>;
};

export type DailyApi = {
  /** False on a browser Daily can't run in. */
  supported(): boolean;
  /** Daily Prebuilt in an iframe filling `parent`. */
  create(parent: HTMLElement): CallFrame;
};

let loading: Promise<DailyApi> | null = null;

export function loadDaily(): Promise<DailyApi> {
  loading ??= import('./frame')
    .then((m) => m.daily)
    .catch((e: unknown) => {
      // Offline or blocked: the next Try again loads it afresh.
      loading = null;
      throw e;
    });
  return loading;
}

export { cameraReason, fatalReason, notOpenYet, outcomeFor } from './reasons';

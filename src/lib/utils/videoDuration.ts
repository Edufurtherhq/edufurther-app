/** Long enough for a phone to parse a large file's header; past it the length is "unknown". */
export const DURATION_TIMEOUT_MS = 10_000;

/**
 * A picked video's length in seconds, from its metadata (a `<video>` loading
 * an object URL; nothing is uploaded). Null when it can't be read: an
 * unsupported codec, a recording that reports Infinity (a MediaRecorder WebM),
 * or no answer in time. The caller lets those through; the server decides.
 * The object URL is always revoked.
 */
export function readVideoDuration(
  file: File,
  timeoutMs = DURATION_TIMEOUT_MS,
): Promise<number | null> {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = (seconds: number | null) => {
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute('src');
      // Unloads it, so the browser lets go of the file now, not at garbage collection.
      try {
        video.load();
      } catch {
        // Nothing to unload.
      }
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => {
      const d = video.duration;
      done(Number.isFinite(d) && d > 0 ? d : null);
    };
    video.onerror = () => done(null);
    timer = setTimeout(() => done(null), timeoutMs);
    video.src = url;
  });
}

/** `0:48`, `1:42`: a length as the duration chip and the too-long line say it. */
export function formatClipLength(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

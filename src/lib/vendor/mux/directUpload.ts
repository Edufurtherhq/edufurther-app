/**
 * Mux direct upload: the whole file in one PUT to the signed URL the backend
 * minted (no SDK; this folder is still where the video host enters, so a
 * change of host changes only here). XMLHttpRequest, not fetch: fetch can't
 * report upload progress. Cross-origin: Mux's CORS allows only the deployed
 * app's origin (the backend sets it), so the real PUT works on staging, not
 * on localhost.
 *
 * The URL is a credential: it is never logged, stored or put in an error.
 */

/** No progress for this long: the upload has stalled, so it is given up as a network failure. */
export const STALL_MS = 60_000;

/** Why a PUT failed, without the URL or the host's text. */
export class VideoUploadError extends Error {
  constructor(
    readonly reason: 'network' | 'refused' | 'aborted',
    readonly status?: number,
  ) {
    super(
      reason === 'refused' ? `Video upload refused (${status ?? 'url'})` : `Video upload ${reason}`,
    );
    this.name = reason === 'aborted' ? 'AbortError' : 'VideoUploadError';
  }
}

/** https only, or our own origin (the phase A mock's PUT target). */
function allowed(url: string): boolean {
  try {
    const u = new URL(url);
    const own = typeof window !== 'undefined' && u.origin === window.location.origin;
    return u.protocol === 'https:' || own;
  } catch {
    return false;
  }
}

/**
 * PUT `file` to `url`. `onProgress` gets whole percents (0 to 100) as bytes
 * leave; `signal` aborts (Cancel upload) and rejects with reason `aborted`.
 * No total timeout (a slow phone on a big file is fine), but a minute without
 * any progress is a stall: it is aborted and rejects as `network`.
 */
export function putVideo(
  url: string,
  file: Blob,
  onProgress: (pct: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!allowed(url)) {
      reject(new VideoUploadError('refused'));
      return;
    }
    if (signal?.aborted) {
      reject(new VideoUploadError('aborted'));
      return;
    }
    const xhr = new XMLHttpRequest();
    let stalled = false;
    let watch: ReturnType<typeof setTimeout> | undefined;
    const rewatch = () => {
      clearTimeout(watch);
      watch = setTimeout(() => {
        stalled = true;
        xhr.abort();
      }, STALL_MS);
    };
    const onAbort = () => xhr.abort();
    const settle = (fn: () => void) => {
      clearTimeout(watch);
      signal?.removeEventListener('abort', onAbort);
      fn();
    };
    xhr.upload.onprogress = (e) => {
      rewatch();
      if (e.lengthComputable && e.total > 0) {
        onProgress(Math.min(100, Math.floor((e.loaded / e.total) * 100)));
      }
    };
    xhr.onload = () =>
      settle(() => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve();
        } else reject(new VideoUploadError('refused', xhr.status));
      });
    xhr.onerror = () => settle(() => reject(new VideoUploadError('network')));
    xhr.ontimeout = () => settle(() => reject(new VideoUploadError('network')));
    xhr.onabort = () => settle(() => reject(new VideoUploadError(stalled ? 'network' : 'aborted')));
    signal?.addEventListener('abort', onAbort);
    xhr.open('PUT', url);
    xhr.send(file);
    rewatch();
  });
}

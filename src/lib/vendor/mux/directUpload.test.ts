import { putVideo, STALL_MS, VideoUploadError } from './directUpload';

/** A stand-in XMLHttpRequest the test drives by hand. */
class FakeXhr {
  static last: FakeXhr;
  upload: { onprogress: ((e: ProgressEvent) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeout: (() => void) | null = null;
  onabort: (() => void) | null = null;
  status = 0;
  method = '';
  url = '';
  body: unknown;
  constructor() {
    FakeXhr.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  send(body: unknown) {
    this.body = body;
  }
  abort() {
    this.onabort?.();
  }
  progress(loaded: number, total: number) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total } as ProgressEvent);
  }
}

const real = globalThis.XMLHttpRequest;
beforeEach(() => {
  globalThis.XMLHttpRequest = FakeXhr as unknown as typeof XMLHttpRequest;
});
afterEach(() => {
  globalThis.XMLHttpRequest = real;
});

const file = new Blob(['video']);

describe('putVideo: a stalled upload', () => {
  afterEach(() => vi.useRealTimers());

  it('no progress for a minute: aborted and rejected as network, not as a cancel', async () => {
    vi.useFakeTimers();
    const p = putVideo('https://host.test/u/1', file, vi.fn());
    const caught = p.catch((x: unknown) => x);
    const x = FakeXhr.last;
    vi.advanceTimersByTime(STALL_MS - 1000);
    x.progress(1, 10);
    vi.advanceTimersByTime(STALL_MS - 1000);
    // Still going: each progress event resets the watch.
    x.progress(2, 10);
    vi.advanceTimersByTime(STALL_MS);
    const e = (await caught) as VideoUploadError;
    expect(e.reason).toBe('network');
    expect(e.name).not.toBe('AbortError');
  });

  it('a finished upload leaves no watch behind', async () => {
    vi.useFakeTimers();
    const p = putVideo('https://host.test/u/1', file, vi.fn());
    FakeXhr.last.status = 200;
    FakeXhr.last.onload?.();
    await expect(p).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('putVideo: only to a secure host', () => {
  it('an http: URL on another origin is refused before anything is sent', async () => {
    FakeXhr.last = undefined as unknown as FakeXhr;
    await expect(putVideo('http://host.test/u/1', file, vi.fn())).rejects.toMatchObject({
      reason: 'refused',
    });
    expect(FakeXhr.last).toBeUndefined();
  });

  it('our own origin is allowed (the phase A mock), https anywhere', async () => {
    const own = putVideo(`${window.location.origin}/api/mock/video-upload/t`, file, vi.fn());
    expect(FakeXhr.last.url).toBe(`${window.location.origin}/api/mock/video-upload/t`);
    FakeXhr.last.status = 200;
    FakeXhr.last.onload?.();
    await expect(own).resolves.toBeUndefined();
  });

  it('a URL that doesn’t parse is refused', async () => {
    await expect(putVideo('not a url', file, vi.fn())).rejects.toMatchObject({ reason: 'refused' });
  });
});

describe('putVideo: one PUT of the whole file', () => {
  it('PUTs the file to the URL, reports whole percents, and resolves on 2xx', async () => {
    const pct = vi.fn();
    const p = putVideo('https://host.test/u/1', file, pct);
    const x = FakeXhr.last;
    expect([x.method, x.url, x.body]).toEqual(['PUT', 'https://host.test/u/1', file]);
    x.progress(1, 3);
    x.progress(3, 3);
    x.status = 200;
    x.onload?.();
    await expect(p).resolves.toBeUndefined();
    expect(pct.mock.calls.map((c) => c[0])).toEqual([33, 100, 100]);
  });

  it('a refusal rejects with its status and never the URL', async () => {
    const p = putVideo('https://host.test/u/secret', file, vi.fn());
    FakeXhr.last.status = 403;
    FakeXhr.last.onload?.();
    const e = (await p.catch((x: unknown) => x)) as VideoUploadError;
    expect(e).toBeInstanceOf(VideoUploadError);
    expect([e.reason, e.status]).toEqual(['refused', 403]);
    expect(e.message).not.toContain('secret');
  });

  it('a network failure rejects as network', async () => {
    const p = putVideo('https://host.test/u/1', file, vi.fn());
    FakeXhr.last.onerror?.();
    await expect(p).rejects.toMatchObject({ reason: 'network' });
  });

  it('Cancel aborts the request and rejects as aborted', async () => {
    const ctrl = new AbortController();
    const p = putVideo('https://host.test/u/1', file, vi.fn(), ctrl.signal);
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ reason: 'aborted', name: 'AbortError' });
  });

  it('an already aborted signal sends nothing', async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    FakeXhr.last = undefined as unknown as FakeXhr;
    await expect(
      putVideo('https://host.test/u/1', file, vi.fn(), ctrl.signal),
    ).rejects.toMatchObject({ reason: 'aborted' });
    expect(FakeXhr.last).toBeUndefined();
  });
});

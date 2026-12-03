import { putVideo, VideoUploadError } from './directUpload';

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

import { shareOrCopy } from './shareLink';

const PAYLOAD = { url: 'https://app.test/wrapped/2026' };

describe('shareOrCopy', () => {
  const nav = navigator as unknown as { share?: unknown; canShare?: unknown };
  afterEach(() => {
    delete nav.share;
    delete nav.canShare;
  });

  it('copies where there is no share sheet, and says if the copy failed', async () => {
    expect(await shareOrCopy(PAYLOAD, async () => true)).toBe('copy');
    expect(await shareOrCopy(PAYLOAD, async () => false)).toBe('failed');
  });

  it('copies when the share sheet can’t take this payload', async () => {
    nav.share = vi.fn();
    nav.canShare = () => false;
    const copy = vi.fn(async () => true);
    expect(await shareOrCopy(PAYLOAD, copy)).toBe('copy');
    expect(nav.share).not.toHaveBeenCalled();
  });

  it('uses the share sheet, and a dismissal is not a failure', async () => {
    const copy = vi.fn(async () => true);
    nav.share = vi.fn(async () => undefined);
    expect(await shareOrCopy(PAYLOAD, copy)).toBe('native');
    expect(nav.share).toHaveBeenCalledWith(PAYLOAD);
    nav.share = vi.fn(async () =>
      Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })),
    );
    expect(await shareOrCopy(PAYLOAD, copy)).toBe('dismissed');
    expect(copy).not.toHaveBeenCalled();
  });

  it('falls back to copying when the share sheet fails', async () => {
    nav.share = vi.fn(async () => Promise.reject(new Error('NotAllowed')));
    expect(await shareOrCopy(PAYLOAD, async () => true)).toBe('copy');
  });
});

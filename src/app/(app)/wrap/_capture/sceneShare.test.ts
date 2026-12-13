import { sceneShareUrl, shareSceneImage } from './sceneShare';

const PROFILE =
  'https://app.edufurther.org/mentors/goodness-ajamu?utm_source=linkedin&utm_medium=wrap&utm_campaign=mentor_2026&utm_content=carousel';

describe('sceneShareUrl', () => {
  it("the mentor's own link with this page's tags in place of the carousel's", () => {
    const u = new URL(sceneShareUrl(PROFILE, 2026, 'minutes'));
    expect(`${u.origin}${u.pathname}`).toBe('https://app.edufurther.org/mentors/goodness-ajamu');
    expect(Object.fromEntries(u.searchParams)).toEqual({
      utm_source: 'share',
      utm_medium: 'social',
      utm_campaign: 'mentor_2026',
      utm_content: 'minutes',
    });
  });
});

describe('shareSceneImage', () => {
  const nav = navigator as Navigator & Record<string, unknown>;
  const saved = { share: nav.share, canShare: nav.canShare, userActivation: nav.userActivation };
  const set = (k: string, v: unknown) =>
    Object.defineProperty(navigator, k, { value: v, configurable: true, writable: true });
  afterEach(() => {
    for (const [k, v] of Object.entries(saved)) set(k, v);
  });

  function input(over: Partial<Parameters<typeof shareSceneImage>[0]> = {}) {
    return {
      png: new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
      fileName: 'EduFurther-Wrap-2026-Goodness-minutes.png',
      title: 'My 2026 on EduFurther',
      text: 'My 2026 as a mentor on EduFurther. Book a session with me:',
      url: 'https://app.edufurther.org/mentors/goodness-ajamu?utm_content=minutes',
      download: vi.fn(),
      copy: vi.fn(async () => true),
      preview: false,
      ...over,
    };
  }

  it('a phone (files can be shared): the share sheet takes the image and the line with the link', async () => {
    const share = vi.fn(async (_d: ShareData) => {});
    set('share', share);
    set('canShare', (d: ShareData) => !!d.files?.length);
    const i = input();
    expect(await shareSceneImage(i)).toEqual({ kind: 'shared', method: 'share_sheet' });
    const data = share.mock.calls[0]![0];
    expect(data.files![0]).toBeInstanceOf(File);
    expect(data.files![0]!.name).toBe(i.fileName);
    expect(data.files![0]!.type).toBe('image/png');
    expect(data.text).toBe(`${i.text} ${i.url}`);
    expect(i.download).not.toHaveBeenCalled();
    expect(i.copy).not.toHaveBeenCalled();
  });

  it('closing the share sheet is not a failure: nothing more happens', async () => {
    set('share', async () => {
      throw Object.assign(new Error('closed'), { name: 'AbortError' });
    });
    set('canShare', () => true);
    const i = input();
    expect(await shareSceneImage(i)).toEqual({ kind: 'dismissed' });
    expect(i.download).not.toHaveBeenCalled();
  });

  it('a share sheet that refuses: the image is saved and the link copied instead', async () => {
    set('share', async () => {
      throw Object.assign(new Error('no'), { name: 'NotAllowedError' });
    });
    set('canShare', () => true);
    const i = input();
    expect(await shareSceneImage(i)).toEqual({ kind: 'saved', method: 'copy', copied: true });
    expect(i.download).toHaveBeenCalledTimes(1);
  });

  it('a desktop (no files): saves the image and copies the link, never a link-only sheet', async () => {
    const share = vi.fn(async () => {});
    set('share', share);
    set('canShare', (d: ShareData) => !d.files);
    const i = input();
    expect(await shareSceneImage(i)).toEqual({ kind: 'saved', method: 'copy', copied: true });
    expect(share).not.toHaveBeenCalled();
    expect(i.download).toHaveBeenCalledTimes(1);
    expect(i.copy).toHaveBeenCalledWith(i.url);
  });

  it('no share API and no clipboard: the image is still saved', async () => {
    set('share', undefined);
    set('canShare', undefined);
    const i = input({ copy: vi.fn(async () => false) });
    expect(await shareSceneImage(i)).toEqual({ kind: 'saved', method: 'download', copied: false });
    expect(i.download).toHaveBeenCalledTimes(1);
  });

  it('a copy that never answers reads as not copied: the bar is not held busy', async () => {
    vi.useFakeTimers();
    set('share', undefined);
    set('canShare', undefined);
    const i = input({ copy: vi.fn(() => new Promise<boolean>(() => {})) });
    const out = shareSceneImage(i);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await out).toEqual({ kind: 'saved', method: 'download', copied: false });
    vi.useRealTimers();
  });

  it("the tap's permission ran out while the image was drawn: nothing is tried yet", async () => {
    const share = vi.fn(async () => {});
    set('share', share);
    set('canShare', () => true);
    set('userActivation', { isActive: false, hasBeenActive: true });
    const i = input();
    expect(await shareSceneImage(i)).toEqual({ kind: 'again' });
    expect(share).not.toHaveBeenCalled();
    expect(i.download).not.toHaveBeenCalled();
  });

  it('a preview only saves the image: no share sheet, no copied link', async () => {
    const share = vi.fn(async () => {});
    set('share', share);
    set('canShare', () => true);
    const i = input({ preview: true });
    expect(await shareSceneImage(i)).toEqual({ kind: 'preview' });
    expect(share).not.toHaveBeenCalled();
    expect(i.copy).not.toHaveBeenCalled();
    expect(i.download).toHaveBeenCalledTimes(1);
  });
});

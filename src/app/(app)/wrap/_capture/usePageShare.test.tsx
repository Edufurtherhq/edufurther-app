import { render, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { REGISTRY_2026 } from '../_scenes/2026/registry';
import { active, goodness, light, muhammad } from '../_scenes/2026/sceneTestKit';
import { SHARE_PAGES_2026, resolveScenes } from '../_scenes';
import { usePageShare } from './usePageShare';

// The capture needs a real browser: the seam is checked for what it is given.
const h = vi.hoisted(() => ({
  drawn: [] as HTMLElement[],
  capture: vi.fn(async (node: HTMLElement, _o: unknown) => {
    h.drawn.push(node.cloneNode(true) as HTMLElement);
    return new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  }),
  download: vi.fn(),
  track: vi.fn(),
  previewing: false,
}));
vi.mock('@/lib/vendor/screenshot', () => ({ captureImage: h.capture }));
vi.mock('@/lib/utils/download', () => ({ downloadFile: h.download }));
vi.mock('@/lib/analytics/track', () => ({ track: h.track }));
vi.mock('@/lib/api/data/previewStore', () => ({ isPreviewing: () => h.previewing }));

/** The dialog's off-screen mount, as a test root. */
const mount = (node: ReactNode) => render(<>{node}</>).unmount;

const nav = navigator as Navigator & Record<string, unknown>;
const set = (k: string, v: unknown) =>
  Object.defineProperty(navigator, k, { value: v, configurable: true, writable: true });
const before = { share: nav.share, canShare: nav.canShare, clipboard: nav.clipboard };

beforeEach(() => {
  h.drawn = [];
  h.capture.mockClear();
  h.download.mockClear();
  h.track.mockClear();
  h.previewing = false;
  set('clipboard', { writeText: async () => {} });
});
afterEach(() => {
  for (const [k, v] of Object.entries(before)) set(k, v);
});

/** Every page this letter plays that shares on its own, as the dialog resolves them. */
function hook(l: WrapLetter, keys: readonly string[] = l.scenes) {
  const scenes = resolveScenes(REGISTRY_2026, keys);
  return renderHook(() => usePageShare(l, scenes, SHARE_PAGES_2026, mount)).result.current!;
}

/** The answers a mentor gave this playback: every quiz is drawn answered. */
const answersFor =
  (l: WrapLetter) =>
  (key: string): number | string | undefined =>
    ({
      minutes: l.figures.minutes,
      rhythm: l.figures.favouriteDay,
      topics: l.figures.topicOptions?.[0]?.key ?? l.figures.topics[0]?.slug,
      share: 1,
    })[key];

describe('usePageShare: the page alone, directly', () => {
  it('shares only the data pages, never the goals form or the letter', () => {
    const s = hook(goodness());
    expect(s.shares('minutes')).toBe(true);
    expect(s.shares('recap')).toBe(true);
    expect(s.shares('goals')).toBe(false);
    expect(s.shares('letter')).toBe(false);
    expect(s.shares('envelope')).toBe(false);
  });

  it('the share sheet with the image on a phone, counted as share_sheet', async () => {
    const share = vi.fn(async (_d: ShareData) => {});
    set('share', share);
    set('canShare', () => true);
    const l = goodness();
    const note = await hook(l).run('minutes', 'share', answersFor(l));
    expect(note).toBeNull();
    expect(h.capture.mock.calls[0]![1]).toEqual({ width: 390, height: 780, scale: 2, type: 'png' });
    const data = share.mock.calls[0]![0];
    expect(data.files![0]!.name).toBe('EduFurther-Wrap-2026-Goodness-minutes.png');
    expect(data.text).toContain(
      'utm_source=share&utm_medium=social&utm_campaign=mentor_2026&utm_content=minutes',
    );
    expect(h.track).toHaveBeenCalledWith('wrap_scene_shared', {
      edition: l.edition.key,
      scene_key: 'minutes',
      method: 'share_sheet',
    });
  });

  it('a desktop: the image saved and the link copied, counted as copy', async () => {
    set('share', undefined);
    set('canShare', undefined);
    const l = goodness();
    expect(await hook(l).run('recap', 'share', answersFor(l))).toBe('Image saved and link copied');
    expect(h.download).toHaveBeenCalledWith(
      'EduFurther-Wrap-2026-Goodness-recap.png',
      expect.any(Uint8Array),
      'image/png',
    );
    expect(h.track).toHaveBeenCalledWith('wrap_scene_shared', {
      edition: l.edition.key,
      scene_key: 'recap',
      method: 'copy',
    });
  });

  it('Download saves the page, counted as download', async () => {
    const l = goodness();
    expect(await hook(l).run('archetype', 'download', answersFor(l))).toBe(
      'Image saved to your device',
    );
    expect(h.download).toHaveBeenCalledTimes(1);
    expect(h.track).toHaveBeenCalledWith('wrap_scene_shared', {
      edition: l.edition.key,
      scene_key: 'archetype',
      method: 'download',
    });
  });

  it('the share sheet’s permission ran out: the image is kept and the next tap sends it', async () => {
    const share = vi.fn(async () => {});
    set('share', share);
    set('canShare', () => true);
    set('userActivation', { isActive: false, hasBeenActive: true });
    const l = goodness();
    const s = hook(l);
    expect(await s.run('minutes', 'share', answersFor(l))).toBe(
      'Your image is ready. Tap Share again to send it.',
    );
    set('userActivation', { isActive: true, hasBeenActive: true });
    expect(await s.run('minutes', 'share', answersFor(l))).toBeNull();
    expect(h.capture).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledTimes(1);
    set('userActivation', undefined);
  });

  it('a kept image is not reused once the answer changed, nor after a share went through', async () => {
    const share = vi.fn(async () => {});
    set('share', share);
    set('canShare', () => true);
    set('userActivation', { isActive: false, hasBeenActive: true });
    const l = goodness();
    const s = hook(l);
    expect(await s.run('minutes', 'share', () => 1200)).toBe(
      'Your image is ready. Tap Share again to send it.',
    );
    set('userActivation', { isActive: true, hasBeenActive: true });
    // The answer changed since: drawn again, not the kept image.
    await s.run('minutes', 'share', () => 1500);
    expect(h.capture).toHaveBeenCalledTimes(2);
    // Shared: nothing kept, so the next share draws again.
    await s.run('minutes', 'share', () => 1500);
    expect(h.capture).toHaveBeenCalledTimes(3);
    expect(share).toHaveBeenCalledTimes(2);
    set('userActivation', undefined);
  });

  it('a drawing that fails rejects (the bar says so; the button is the retry)', async () => {
    h.capture.mockRejectedValueOnce(new Error('blank'));
    const l = goodness();
    await expect(hook(l).run('minutes', 'share', answersFor(l))).rejects.toThrow('blank');
    expect(h.download).not.toHaveBeenCalled();
    expect(h.track).not.toHaveBeenCalled();
  });

  it('Preview as user: download only, nothing shared, nothing counted', async () => {
    h.previewing = true;
    const share = vi.fn(async () => {});
    set('share', share);
    set('canShare', () => true);
    const l = goodness();
    const s = hook(l);
    expect(await s.run('minutes', 'share', answersFor(l))).toBe(
      'Preview: image saved here, not shared',
    );
    expect(await s.run('minutes', 'download', answersFor(l))).toBe(
      'Preview: image saved here, not shared',
    );
    expect(share).not.toHaveBeenCalled();
    expect(h.download).toHaveBeenCalledTimes(2);
    expect(h.track).not.toHaveBeenCalled();
  });
});

/**
 * Owner rule: no mentee is named in a shared image, and no no-show figure.
 * Every shareable page, drawn exactly as it is captured, from letters whose
 * payload still carries mentees' first names (quotes, the carousel's quote)
 * and a no-show count, shows none of them; quotes read "A mentee". Each image
 * stands alone: the EduFurther logo, the mentor's line and profile link.
 */
describe('shared page images name no mentee', () => {
  const NAMES = ['Blessing', 'Racheal', 'Yusuf', 'Aisha', 'Chiamaka', 'Kemi', 'Ifeoma', 'Chidi'];
  const named = (l: WrapLetter): WrapLetter => {
    const quote = (i: number) => ({
      reviewId: `q${i}`,
      text: 'She helped me find my course and my confidence.',
      firstName: NAMES[i % NAMES.length]!,
      recommendScore: 10,
    });
    return {
      ...l,
      // Written reviews named too, as the private letter has them (BE: mentee_first_name).
      reviews: [0, 1, 2].map((i) => ({
        id: `r${i}`,
        text: 'Patient, clear and honest.',
        stars: 5,
        writtenOn: '2026-11-0' + (i + 1),
        menteeFirstName: NAMES[5 + i]!,
      })),
      figures: { ...l.figures, noShowSessions: 4 },
      content: { ...l.content, quotes: [0, 1, 2, 3].map(quote), carouselQuote: quote(4) },
    };
  };
  const shareable = [...SHARE_PAGES_2026].filter((k) => k in REGISTRY_2026);
  const letters = { goodness, muhammad, active, light };

  it('has every shareable page to check', () => {
    expect(shareable.sort()).toEqual([...SHARE_PAGES_2026].sort());
  });

  it.each(Object.entries(letters))('%s: every shareable page', async (_, make) => {
    const l = named(make());
    const s = hook(l, shareable);
    for (const key of shareable) {
      h.drawn = [];
      await s.run(key, 'download', answersFor(l));
      const page = h.drawn[0];
      expect(page, key).toBeDefined();
      const labels = [...page!.querySelectorAll('[aria-label],[alt],[title]')].map((el) =>
        [el.getAttribute('aria-label'), el.getAttribute('alt'), el.getAttribute('title')].join(' '),
      );
      const said = [page!.textContent ?? '', ...labels].join(' ');
      for (const name of NAMES) expect(said, `${key} names ${name}`).not.toContain(name);
      expect(said, key).not.toMatch(/no[- ]?show/i);
      // It stands alone.
      expect(page!.querySelector('img[alt="EduFurther"]'), key).not.toBeNull();
      expect(said, key).toContain(`Book a session with ${l.mentor.firstName}`);
      expect(said, key).toContain(`app.edufurther.org/mentors/${l.mentor.handle}`);
    }
  });

  it('the rating and reviews pages’ notes read "A mentee"', async () => {
    const l = named(goodness());
    const s = hook(l, ['rating', 'reviews']);
    await s.run('rating', 'download', answersFor(l));
    await s.run('reviews', 'download', answersFor(l));
    expect(h.drawn).toHaveLength(2);
    // A still image: the page says so, and "Tap a note…" is marked as a hint it doesn't draw.
    for (const page of h.drawn) {
      expect(page).toHaveAttribute('data-wrap-still');
      const tap = [...page.querySelectorAll('div')].find(
        (d) => d.textContent === 'Tap a note to read it in full',
      );
      expect(tap?.className).toMatch(/\bhint\b/);
    }
    for (const page of h.drawn) {
      expect(page).toHaveTextContent('A mentee');
      for (const name of NAMES) expect(page).not.toHaveTextContent(name);
    }
  });
});

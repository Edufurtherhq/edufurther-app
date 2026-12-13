import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { active, goodness, light, muhammad } from '../../_scenes/2026/sceneTestKit';
import { resolvePages } from '../types';
import { CarouselView } from './CarouselView';
import { CAROUSEL_2026 } from './registry';

/** Every page drawn in turn, two frames each: longer than findBy's 1 s default. */
const SLOW = { timeout: 8000 };

const h = vi.hoisted(() => ({
  track: vi.fn(),
  capture: vi.fn(),
  download: vi.fn(),
}));
vi.mock('@/lib/analytics/track', () => ({ track: h.track }));
// The capture needs a real browser; its seam answers with a tiny real JPEG.
vi.mock('@/lib/vendor/screenshot', () => ({ captureImage: h.capture }));
vi.mock('@/lib/utils/download', () => ({ downloadFile: h.download }));
/** SOI, SOF0 1080×1350 RGB, EOI: enough for the PDF writer. */
const JPEG = new Uint8Array([
  0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x05, 0x46, 0x04, 0x38, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0xff, 0xd9,
]);

const pagesOf = (l: WrapLetter) => resolvePages(CAROUSEL_2026, l.carouselPages, l);

function open(l: WrapLetter = goodness(), onBack = vi.fn()) {
  const pages = pagesOf(l);
  render(<CarouselView letter={l} pages={pages} reduced onBack={onBack} />);
  // Opening is counted on mount (its own test); each test counts from here.
  h.track.mockClear();
  return { pages, onBack };
}

const slide = () => screen.getByRole('group', { name: /^Page \d+ of \d+/ });
const thumbs = () =>
  within(screen.getByText('All pages').parentElement!).getAllByRole('button', {
    name: /^Show page/,
  });
const clip = (writeText: (t: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

beforeEach(() => {
  h.track.mockClear();
  h.download.mockClear();
  h.capture.mockReset();
  h.capture.mockResolvedValue(JPEG);
});

describe('CarouselView (CarouselV2/V3 board)', () => {
  it('opens on page 1 with focus on its heading, every page a thumbnail', () => {
    const { pages } = open();
    expect(screen.getByRole('heading', { name: "Goodness's 2026, page by page." })).toHaveFocus();
    expect(
      screen.getByText(
        `${pages.length} pages · 1080 × 1350 px. Download the PDF and post it on LinkedIn as a document.`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: "Goodness's LinkedIn carousel" })).toHaveAttribute(
      'aria-roledescription',
      'carousel',
    );
    expect(slide()).toHaveAttribute('aria-roledescription', 'slide');
    expect(slide()).toHaveAccessibleName(`Page 1 of ${pages.length}: Letter`);
    expect(thumbs()).toHaveLength(pages.length);
    expect(thumbs()[0]).toHaveAttribute('aria-current', 'true');
    expect(thumbs()[1]).not.toHaveAttribute('aria-current');
  });

  it('the arrows turn the pages and stop at the ends; the page is announced', () => {
    const { pages } = open();
    const prev = screen.getByRole('button', { name: 'Previous page' });
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(prev).toBeDisabled();
    fireEvent.click(next);
    expect(slide()).toHaveAccessibleName(`Page 2 of ${pages.length}: ${pages[1]!.label}`);
    expect(thumbs()[1]).toHaveAttribute('aria-current', 'true');
    expect(
      screen.getByText(`Page 2 of ${pages.length}: ${pages[1]!.label}`, {
        selector: '[role="status"] span',
      }),
    ).toBeInTheDocument();
    for (let i = 2; i < pages.length; i++) fireEvent.click(next);
    expect(next).toBeDisabled();
    expect(prev).toBeEnabled();
  });

  it('a thumbnail shows its page; ←/→ turn, except while typing in the post text', () => {
    const { pages } = open();
    fireEvent.click(thumbs()[3]!);
    expect(slide()).toHaveAccessibleName(`Page 4 of ${pages.length}: ${pages[3]!.label}`);
    act(() => {
      fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    });
    expect(slide()).toHaveAccessibleName(`Page 3 of ${pages.length}: ${pages[2]!.label}`);
    act(() => {
      fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    });
    expect(thumbs()[3]).toHaveAttribute('aria-current', 'true');
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowRight' });
    expect(thumbs()[3]).toHaveAttribute('aria-current', 'true');
  });

  it('Back to your letter', () => {
    const { onBack } = open();
    fireEvent.click(screen.getByRole('button', { name: 'Back to your letter' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('Copy takes the edited text, says so and counts it once', async () => {
    const writeText = vi.fn(async () => {});
    clip(writeText);
    const l = goodness();
    open(l);
    const box = screen.getByRole('textbox', { name: 'Post text · edit before posting' });
    expect(box).toHaveValue(l.content.carouselPost);
    fireEvent.change(box, { target: { value: 'My own words.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy post text' }));
    await screen.findByText('Post text copied');
    expect(writeText).toHaveBeenCalledWith('My own words.');
    expect(h.track).toHaveBeenCalledWith('wrap_post_copied', { edition: l.edition.key });
    expect(h.track).toHaveBeenCalledTimes(1);
  });

  it('a refused clipboard selects the text instead, says how, and counts nothing', async () => {
    clip(vi.fn(async () => Promise.reject(new Error('denied'))));
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Copy post text' }));
    await screen.findByText(/Couldn't copy\. The text is selected/);
    const box = screen.getByRole<HTMLTextAreaElement>('textbox');
    await waitFor(() => expect(box).toHaveFocus());
    expect(box.selectionStart).toBe(0);
    expect(box.selectionEnd).toBe(box.value.length);
    expect(h.track).not.toHaveBeenCalled();
  });

  it('carousel_download off: no Download, no Copy, no how-to; the post text stays to read', () => {
    const l = goodness();
    open({
      ...l,
      edition: { ...l.edition, flags: { ...l.edition.flags, carouselDownload: false } },
    });
    expect(screen.queryByRole('button', { name: 'Copy post text' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Download/ })).toBeNull();
    expect(screen.queryByText(/On LinkedIn:/)).toBeNull();
    expect(screen.queryByText(/Download the PDF/)).toBeNull();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('the post text is 16px on the stacked board (no iOS zoom on focus), 14px wide as drawn', () => {
    // jsdom applies no CSS: the rules themselves carry it.
    const css = readFileSync(join(__dirname, 'CarouselPostText.module.css'), 'utf8');
    expect(css).toMatch(/\.box \{[^}]*font-size: var\(--wrap-text-14\);/);
    expect(css).toMatch(
      /@media \(max-width: 899px\) \{\s*\.box \{\s*font-size: var\(--wrap-text-16\);/,
    );
  });

  it('no post text from the server: no box, no Copy', () => {
    const l = goodness();
    open({ ...l, content: { ...l.content, carouselPost: '' } });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy post text' })).toBeNull();
  });
});

describe('opening the board (wrap_carousel_opened)', () => {
  it('is counted once, with the edition, when the board mounts', () => {
    const l = goodness();
    render(<CarouselView letter={l} pages={pagesOf(l)} reduced onBack={() => {}} />);
    expect(h.track.mock.calls).toEqual([['wrap_carousel_opened', { edition: l.edition.key }]]);
  });
});

describe('Download carousel PDF', () => {
  it('draws every page still, one at a time, then saves the PDF, says so and counts it', async () => {
    const l = goodness();
    const { pages } = open(l);
    const button = screen.getByRole('button', { name: 'Download carousel PDF' });
    fireEvent.click(button);
    expect(
      await screen.findByText(`Preparing page 1 of ${pages.length}`, {
        selector: '[role="status"] span',
      }),
    ).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await screen.findByText(
      `Carousel saved · ${pages.length} pages, 1080 × 1350 PDF`,
      undefined,
      SLOW,
    );
    expect(h.capture).toHaveBeenCalledTimes(pages.length);
    // Each capture is of one page, at the PDF's scale.
    expect(h.capture.mock.calls[0]![0]).toHaveAttribute('aria-roledescription', 'slide');
    expect(h.capture.mock.calls[0]![1]).toMatchObject({ width: 432, height: 540, scale: 2.5 });
    // Still: the archetype's rays and twinkles are held, not turning under the capture.
    const gold = h.capture.mock.calls
      .map((c) => c[0] as HTMLElement)
      .find((n) => n.dataset.ground === 'gold');
    expect(gold?.querySelectorAll('[style*="animation-play-state: paused"]').length).toBe(9);
    const [name, bytes, type] = h.download.mock.calls[0]!;
    expect(name).toBe('EduFurther-Wrap-2026-Goodness.pdf');
    expect(type).toBe('application/pdf');
    const pdf = new TextDecoder('latin1').decode(bytes as Uint8Array);
    expect(pdf).toContain(`/Count ${pages.length}`);
    expect(h.track).toHaveBeenCalledWith('wrap_carousel_downloaded', { edition: l.edition.key });
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).toHaveTextContent('Download carousel PDF');
  });

  it('a second press while busy does nothing', async () => {
    const { pages } = open();
    const button = screen.getByRole('button', { name: 'Download carousel PDF' });
    fireEvent.click(button);
    fireEvent.click(button);
    await screen.findByText(/Carousel saved/, undefined, SLOW);
    expect(h.capture).toHaveBeenCalledTimes(pages.length);
    expect(h.download).toHaveBeenCalledTimes(1);
  });

  it('a failed draw: says so, saves nothing, counts nothing, and can be tried again', async () => {
    h.capture.mockRejectedValueOnce(new Error('blank'));
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Download carousel PDF' }));
    await screen.findByText("Couldn't make the PDF. Try again.", undefined, SLOW);
    expect(h.download).not.toHaveBeenCalled();
    expect(h.track).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Download carousel PDF' }));
    await screen.findByText(/Carousel saved/, undefined, SLOW);
    expect(h.download).toHaveBeenCalledTimes(1);
  });
});

describe('no mentee name reaches the board or its post text', () => {
  const SENTINEL = 'Qzxmentee';
  it.each([
    ['goodness', goodness],
    ['muhammad', muhammad],
    ['active', active],
    ['light', light],
  ])('%s', (_n, letter) => {
    const l0 = letter();
    const l: WrapLetter = {
      ...l0,
      // The private letter's review bylines (mentee_first_name) never reach the carousel.
      reviews: l0.reviews.map((r) => ({ ...r, menteeFirstName: SENTINEL })),
      content: {
        ...l0.content,
        quotes: l0.content.quotes.map((q) => ({ ...q, firstName: SENTINEL })),
        carouselQuote: l0.content.carouselQuote && {
          ...l0.content.carouselQuote,
          firstName: SENTINEL,
        },
      },
    };
    const { pages } = open(l);
    // Every page in turn, so each is drawn on the board, not only the first.
    for (let i = 1; i < pages.length; i++)
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(document.body.innerHTML).not.toContain(SENTINEL);
    expect(screen.queryByRole('textbox')?.textContent ?? '').not.toContain(SENTINEL);
    expect(
      (screen.queryByRole('textbox') as HTMLTextAreaElement | null)?.value ?? '',
    ).not.toContain(SENTINEL);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { active, goodness, light, muhammad } from '../../_scenes/2026/sceneTestKit';
import { resolvePages } from '../types';
import { CarouselView } from './CarouselView';
import { CAROUSEL_2026 } from './registry';

const h = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@/lib/analytics/track', () => ({ track: h.track }));

const pagesOf = (l: WrapLetter) => resolvePages(CAROUSEL_2026, l.carouselPages, l);

function open(l: WrapLetter = goodness(), onBack = vi.fn()) {
  const pages = pagesOf(l);
  render(<CarouselView letter={l} pages={pages} reduced onBack={onBack} />);
  return { pages, onBack };
}

const slide = () => screen.getByRole('group', { name: /^Page \d+ of \d+/ });
const thumbs = () =>
  within(screen.getByText('All pages').parentElement!).getAllByRole('button', {
    name: /^Show page/,
  });
const clip = (writeText: (t: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

beforeEach(() => h.track.mockClear());

describe('CarouselView (CarouselV2/V3 board)', () => {
  it('opens on page 1 with focus on its heading, every page a thumbnail', () => {
    const { pages } = open();
    expect(screen.getByRole('heading', { name: "Goodness's 2026, page by page." })).toHaveFocus();
    expect(screen.getByText(`${pages.length} pages · 1080 × 1350 px.`)).toBeInTheDocument();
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

  it('carousel_download off: no Copy (and no Download); the post text stays to read', () => {
    const l = goodness();
    open({
      ...l,
      edition: { ...l.edition, flags: { ...l.edition.flags, carouselDownload: false } },
    });
    expect(screen.queryByRole('button', { name: 'Copy post text' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Download/ })).toBeNull();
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

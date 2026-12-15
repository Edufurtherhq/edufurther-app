import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { active, light, mockCtl } from './sceneTestKit';
import { selectReviews } from './rating/ratingFrame';
import { RatingScene } from './rating/RatingScene';

/** Contract v2's reviews scene, in rating's place (LetterV2/V3 scene 9). */

describe('reviews', () => {
  it('an active letter: the average first, then up to four notes, newest first, each signed "Recommends N/10" (V2) or with stars and a date, and the mentee’s first name when there is one', () => {
    const view = selectReviews(active());
    expect(view.rating).toEqual({ value: 5, count: 4 });
    render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(
      screen.getByRole('img', { name: 'Rated 5.0 out of 5 from 4 reviews' }),
    ).toBeInTheDocument();
    // Read out once (sr-only) beside its typed copy.
    expect(screen.getAllByText("But numbers alone can't tell the whole story.")).toHaveLength(2);
    expect(screen.getByRole('heading')).toHaveTextContent('Your mentees had kind words for you.');
    expect(screen.getByText('Tap a note to read it in full')).toBeInTheDocument();
    expect(screen.getByText('4 mentees wrote you reviews.')).toBeInTheDocument();
    const cards = screen.getAllByRole('button');
    expect(cards).toHaveLength(4);
    // The first three carry their recommend score, signed as V2 draws it; the fourth has
    // none, so its stars and date.
    expect(cards[0]).toHaveTextContent('Recommends 10/10');
    expect(cards[1]).toHaveTextContent('Recommends 9/10');
    expect(cards[2]).toHaveTextContent('Recommends 10/10');
    expect(cards[3]).not.toHaveTextContent(/Recommends/);
    expect(screen.getAllByRole('img', { name: 'Rated 5 out of 5' })).toHaveLength(1);
    expect(cards[3]).toHaveTextContent('19 Jun 2026');
    // The private letter names the reviewer; a review with no name shows none.
    expect(cards[0]).toHaveTextContent('Kemi');
    expect(cards[2]).toHaveTextContent('Ifeoma');
    expect(cards[3]).toHaveTextContent('Tunde');
    expect(cards[1]).not.toHaveTextContent(/Kemi|Ifeoma|Tunde|A mentee/);
    expect(screen.queryByText('A mentee')).toBeNull();
  });

  it('never stacks more than four', () => {
    const l = active();
    l.reviews = [...l.reviews, ...l.reviews];
    expect(selectReviews(l).reviews).toHaveLength(4);
  });

  it.each([1, 2, 3])('an active letter with %i review(s) stacks what it has', (n) => {
    const l = active();
    l.reviews = l.reviews.slice(0, n);
    render(<RatingScene t={1} reduced view={selectReviews(l)} ctl={mockCtl()} />);
    expect(screen.getByRole('heading')).toHaveTextContent(
      n === 1 ? 'Your mentee had kind words for you.' : 'Your mentees had kind words for you.',
    );
    expect(screen.queryAllByRole('button')).toHaveLength(n === 1 ? 0 : n);
  });

  it('no rating: the notes alone, never an empty figure', () => {
    const l = active();
    l.figures = { ...l.figures, rating: null };
    render(<RatingScene t={1} reduced view={selectReviews(l)} ctl={mockCtl()} />);
    expect(screen.queryByText('average rating')).toBeNull();
    expect(screen.queryAllByText("But numbers alone can't tell the whole story.")).toHaveLength(0);
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('reviews sent before ids land still stack, keyed by place and date', () => {
    const view = selectReviews(active());
    view.reviews = view.reviews.map((r) => ({ ...r, id: null }));
    render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('a review written before stars existed shows its date and no stars, never "0 out of 5"', () => {
    const view = selectReviews(active());
    view.reviews = view.reviews.map((r, i) =>
      i === 0 ? { ...r, stars: null, recommendScore: null } : r,
    );
    render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    const [first] = screen.getAllByRole('button');
    expect(first).toHaveTextContent('28 Nov 2026');
    expect(first!.querySelector('[role="img"]')).toBeNull();
    expect(screen.queryByRole('img', { name: /Rated 0/ })).toBeNull();
  });

  it('a light letter: the average, then its newest review alone, whole, labelled by its year (V3)', () => {
    const l = light();
    l.reviews = [...l.reviews, { ...l.reviews[0]!, id: 'older', text: 'An older note.' }];
    const view = selectReviews(l);
    expect(view.reviews).toHaveLength(1);
    render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(
      screen.getByRole('img', { name: 'Rated 5.0 out of 5 from 1 review' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading')).toHaveTextContent('Your mentee had kind words for you.');
    expect(screen.queryByText('Tap a note to read it in full')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/rewrite my personal statement/)).toBeInTheDocument();
    expect(screen.queryByText('An older note.')).toBeNull();
    expect(screen.getByText('Mentee review · 2026')).toBeInTheDocument();
    expect(screen.getByText('Chidi')).toBeInTheDocument();
    expect(screen.getByText('A mentee wrote you a review.')).toBeInTheDocument();
  });

  it('a single note that runs past its lines opens on tap', () => {
    const tall = vi
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.textContent?.startsWith('Tolu helped') ? 400 : 0;
      });
    try {
      render(<RatingScene t={1} reduced view={selectReviews(light())} ctl={mockCtl()} />);
      const note = screen.getByRole('button', { name: /rewrite my personal statement/ });
      expect(note).toHaveAttribute('aria-expanded', 'false');
      const words = screen.getByText(/rewrite my personal statement/);
      expect(words.className).not.toMatch(/textOpen/);
      fireEvent.click(note);
      expect(note).toHaveAttribute('aria-expanded', 'true');
      // The nine-line clamp is released (.textOpen comes after .textWhole in the CSS).
      expect(words.className).toMatch(/textWhole/);
      expect(words.className).toMatch(/textOpen/);
      // Equal specificity: .textOpen must come last in the sheet to win the clamp.
      const css = readFileSync(join(__dirname, 'rating/RatingScene.module.css'), 'utf8');
      expect(css.indexOf('.textOpen {')).toBeGreaterThan(css.indexOf('.textWhole {'));
      expect(css.indexOf('.textOpen {')).toBeGreaterThan(css.indexOf('.text {'));
    } finally {
      tall.mockRestore();
    }
  });

  it('a single note that grows past its lines after mount (font, turn, Wide) still opens', () => {
    let grown = false;
    let resized: (() => void) | undefined;
    const tall = vi
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return grown && this.textContent?.startsWith('Tolu helped') ? 400 : 0;
      });
    const RO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: () => void) {
        resized = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      render(<RatingScene t={1} reduced view={selectReviews(light())} ctl={mockCtl()} />);
      expect(screen.queryByRole('button', { name: /rewrite my personal statement/ })).toBeNull();
      grown = true;
      act(() => resized?.());
      expect(screen.getByRole('button', { name: /rewrite my personal statement/ })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    } finally {
      globalThis.ResizeObserver = RO;
      tall.mockRestore();
    }
  });
});

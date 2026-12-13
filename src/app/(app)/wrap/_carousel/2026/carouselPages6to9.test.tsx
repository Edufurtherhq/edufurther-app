import { screen } from '@testing-library/react';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { archetypeLine, possessive } from '@/lib/copy/wrapCarousel';
import { active, goodness, light, muhammad } from '../../_scenes/2026/sceneTestKit';
import { resolvePages } from '../types';
import { renderPages } from './carouselTestKit';
import {
  fitUrl,
  printedUrl,
  selectArchetypePage,
  selectRatingPage,
  selectSharePage,
  selectTopicsPage,
} from './pageViews';
import { quoteSize } from './pages/RatingPage';
import { CAROUSEL_2026 } from './registry';

const keysOf = (l: WrapLetter) => resolvePages(CAROUSEL_2026, l.carouselPages, l).map((p) => p.key);

describe('page 6, share', () => {
  it('says the share by name, with the letter’s "1 in every N"', () => {
    // A v1 letter's comparison (the spec sends null since 12 Dec).
    const g = goodness();
    const l = { ...g, figures: { ...g.figures, topPct: 6 } };
    renderPages(l, ['share']);
    expect(screen.getByText('33.6')).toBeInTheDocument();
    expect(
      screen.getByText(`of all mentoring time on EduFurther was ${possessive('Goodness')}.`),
    ).toBeInTheDocument();
    expect(screen.getByText('1 in every 3')).toBeInTheDocument();
    expect(screen.getByText('Top 6% of mentors')).toBeInTheDocument();
  });

  it('has no "Top N%" in v2 (no comparing mentors)', () => {
    renderPages(active(), ['share']);
    expect(screen.queryByText(/^Top \d+% of mentors$/)).not.toBeInTheDocument();
  });

  it('is skipped without a share', () => {
    const l = goodness();
    expect(selectSharePage({ ...l, figures: { ...l.figures, sharePct: null } })).toBeNull();
    expect(keysOf({ ...l, figures: { ...l.figures, sharePct: null } })).not.toContain('share');
  });
});

describe('page 6, topics', () => {
  it('v1: the top share, then at most five bars, the top first', () => {
    const l = muhammad();
    renderPages(l, ['topics']);
    const top = l.figures.topics[0]!;
    expect(screen.getByText(String(top.pct))).toBeInTheDocument();
    const chart = screen.getByRole('img', { name: /^Sessions by topic/ });
    expect(chart.children.length).toBe(Math.min(5, l.figures.topics.length));
    expect(chart.children[0]).toHaveAttribute('data-top');
  });

  it('v2: the top topic’s sessions, never a percentage, no bars', () => {
    const l = active();
    const v = selectTopicsPage(l);
    expect(v?.kind).toBe('sessions');
    renderPages(l, ['topics']);
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText(/sessions were on document preparation\.$/)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Sessions by topic/ })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\d%/);
  });

  it('is skipped with no topics', () => {
    const l = active();
    expect(selectTopicsPage({ ...l, figures: { ...l.figures, topTopic: null } })).toBeNull();
  });
});

describe('page 7, rating', () => {
  it('draws the average, its stars and the PM’s quote, bylined "A mentee"', () => {
    const l = goodness();
    renderPages(l, ['rating']);
    expect(screen.getByText('5.0')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Rated 5\.0 out of 5/ })).toBeInTheDocument();
    expect(screen.getByText(l.content.carouselQuote!.text)).toBeInTheDocument();
    expect(screen.getByText('A mentee')).toBeInTheDocument();
  });

  it('keeps the stars when no quote is picked, and draws no card', () => {
    const l = goodness();
    renderPages({ ...l, content: { ...l.content, carouselQuote: null } }, ['rating']);
    expect(screen.getByText('5.0')).toBeInTheDocument();
    expect(screen.queryByText('A mentee')).not.toBeInTheDocument();
  });

  it('is skipped when there is no rating (the guard)', () => {
    const l = goodness();
    const none = { ...l, figures: { ...l.figures, rating: null } };
    expect(selectRatingPage(none)).toBeNull();
    expect(keysOf(none)).not.toContain('rating');
  });

  it('is year-neutral: reviews count from any year (owner, 12 Dec)', () => {
    const { container } = renderPages(goodness(), ['rating']);
    // The footer's "Goodness · 2026 · 1/1" is the edition, not the reviews.
    const words = container.textContent!.replace(/\S+ · \d{4} · \d+\/\d+/, '');
    expect(words).not.toMatch(/this year|20\d\d/i);
  });

  it('sizes a long quote down so it stays on the page', () => {
    expect(quoteSize('x'.repeat(118))).toBe('lg');
    expect(quoteSize('x'.repeat(160))).toBe('md');
    expect(quoteSize('x'.repeat(300))).toBe('sm');
  });
});

describe('page 8, the archetype', () => {
  it('names the archetype and says its line about the mentor', () => {
    renderPages(active(), ['archetype']);
    expect(
      screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === 'The Anchor'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('The steady presence the whole community leans on.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${possessive('Adaeze')} EduFurther 2026 mentor signature`),
    ).toBeInTheDocument();
  });

  it('finds a v1 letter’s archetype by its glyph', () => {
    expect(selectArchetypePage(goodness())?.line).toBe(
      'The steady presence the whole community leans on.',
    );
  });

  it('never says "you": every line by name, an unknown one only where it doesn’t', () => {
    for (const key of [
      'anchor',
      'trusted_guide',
      'steady_hand',
      'all_rounder',
      'wordsmith',
      'pathfinder',
    ])
      expect(archetypeLine(key, 'You were there.', 'Tolu')).not.toMatch(/\byou(r)?\b/i);
    expect(archetypeLine('new_one', 'Always there. You helped.', 'Tolu')).toBe('Always there.');
  });

  it('is skipped with no archetype (v2)', () => {
    const l = active();
    const none = { ...l, content: { ...l.content, archetype: null } };
    expect(selectArchetypePage(none)).toBeNull();
    expect(keysOf(none)).not.toContain('archetype');
  });
});

describe('page 9, the P.S.', () => {
  it('asks about next year and prints the profile without scheme or tracking', () => {
    const l = goodness();
    renderPages(l, ['ps']);
    expect(
      screen.getByText('Applying to fully funded grad school abroad in 2027?'),
    ).toBeInTheDocument();
    expect(screen.getByText('app.edufurther.org/mentors/goodness-ajamu')).toBeInTheDocument();
  });

  it('prints any address it is given, never a broken one', () => {
    expect(printedUrl('https://app.edufurther.org/mentors/x/?utm_source=a#b')).toBe(
      'app.edufurther.org/mentors/x',
    );
    expect(printedUrl('not a url?utm=1')).toBe('not a url');
  });

  it('keeps a long handle on one line: a smaller step, then shortened in the middle', () => {
    const host = 'app.edufurther.org/mentors/';
    expect(fitUrl(`${host}ada`)).toEqual({ url: `${host}ada`, urlSize: 'md' });
    expect(fitUrl(`${host}goodness-ajamu-ola`).urlSize).toBe('sm');
    expect(fitUrl(`${host}oluwaseun-adeyemi-ba`).urlSize).toBe('xs');
    const long = `${host}oluwaseunfunmi-adeyemi-bankole-okonkwo`;
    const fit = fitUrl(long);
    expect(fit.urlSize).toBe('xs');
    expect(fit.url).toHaveLength(50);
    expect(fit.url.startsWith('app.edufurther.org/')).toBe(true);
    expect(fit.url.endsWith('okonkwo')).toBe(true);
    expect(fit.url).toContain('\u2026');
  });
});

describe("the backend's list", () => {
  it.each([
    ['goodness', goodness, 9],
    ['muhammad', muhammad, 9],
    ['light', light, null],
  ])('%s: every listed page draws', (_n, letter, n) => {
    const l = letter();
    expect(keysOf(l)).toEqual(l.carouselPages);
    if (n) expect(keysOf(l)).toHaveLength(n);
  });
});

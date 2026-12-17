import { screen } from '@testing-library/react';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { possessive, articleFor } from '@/lib/copy/wrapCarousel';
import { active, goodness, light, muhammad } from '../../_scenes/2026/sceneTestKit';
import { resolvePages } from '../types';
import type { CarouselGround } from './CarouselPage';
import { ALL_KEYS, renderPages } from './carouselTestKit';
import { AT_REST, pageMotion } from './pageMotion';
import { selectMinutes } from '../../_scenes/2026/minutes/minutesFrame';
import { selectLetterPage, selectMinutesPage } from './pageViews';
import { CAROUSEL_2026 } from './registry';

describe('pageMotion', () => {
  it('starts each rise 18px down and invisible, and ends at rest', () => {
    const start = pageMotion(0);
    expect(start.e1).toEqual({ opacity: 0, y: 18 });
    expect(start.e3.opacity).toBe(0);
    expect(start.seal).toBeCloseTo(0.5);
    expect(AT_REST.e1).toEqual({ opacity: 1, y: 0 });
    expect(AT_REST.e3).toEqual({ opacity: 1, y: 0 });
    expect(AT_REST.seal).toBeCloseTo(1);
  });

  it('staggers the rises: the first is up before the third starts', () => {
    const m = pageMotion(0.4);
    expect(m.e1.opacity).toBeGreaterThan(m.e2.opacity);
    expect(m.e3.opacity).toBe(0);
  });
});

describe('resolvePages', () => {
  it("keeps the backend's order, skipping a key this design doesn't draw", () => {
    const pages = resolvePages(CAROUSEL_2026, ['rhythm', 'not_yet', 'letter'], goodness());
    expect(pages.map((p) => p.key)).toEqual(['rhythm', 'letter']);
  });

  it("draws a v1 letter's momentum as the consistency page", () => {
    const [page] = resolvePages(CAROUSEL_2026, ['momentum'], muhammad());
    expect(page).toMatchObject({ key: 'momentum', ground: 'blueTint' });
  });
});

describe('page 1, the letter', () => {
  it('wears the chip only for a founding mentor, in that stamp’s own words', () => {
    expect(selectLetterPage(active()).chip).toEqual({
      name: 'Founding Mentor',
      sub: 'Joined 2024',
    });
    // Slot 1 is class_of: no chip, and no year worked out from member_since.
    expect(selectLetterPage(light()).chip).toBeNull();
  });

  it('recommends the mentor by name, with the chip text when there is one', () => {
    const l = active();
    renderPages(l, ['letter']);
    expect(screen.getByText(`${l.mentor.firstName}.`)).toBeInTheDocument();
    expect(screen.getByText('Founding Mentor · Joined 2024')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Page 1 of 1: Letter' })).toBeInTheDocument();
  });
});

describe('page 2, minutes', () => {
  const cells = () => screen.getByRole('img', { name: /^The same time as/ }).children.length;

  it('has no unit card when the minutes fill no whole unit', () => {
    const l = goodness();
    const none = {
      ...l,
      content: { ...l.content, comparison: { ...l.content.comparison, count: 0 } },
    };
    expect(selectMinutesPage(none).units).toBeNull();
  });

  it('draws numbered cards up to six units, blocks past that, capped', () => {
    const l = muhammad();
    const { unmount } = renderPages(l, ['minutes']);
    const n = l.content.comparison.count;
    expect(cells()).toBe(Math.min(n, n <= 6 ? 6 : 48));
    unmount();

    const many = {
      ...l,
      content: { ...l.content, comparison: { ...l.content.comparison, count: 500 } },
    };
    renderPages(many, ['minutes']);
    expect(cells()).toBe(48);
    expect(screen.getByText('500')).toBeInTheDocument();
  });

  it("says the same unit and count as the letter, by the mentor's year", () => {
    const at = (l: WrapLetter, minutes: number) => ({
      ...l,
      figures: { ...l.figures, minutes },
    });
    // A busy year at 900 minutes: the server's 45-minute periods give way to the letter's lectures.
    const busy = at(active(), 900);
    const ticket = selectMinutes(busy).ticket!;
    expect(selectMinutesPage(busy).units).toMatchObject({
      label: ticket.unitLabel,
      minutes: ticket.unitMinutes,
      count: ticket.count,
      cards: ticket.cards,
    });
    expect(selectMinutesPage(busy).units).toMatchObject({
      label: 'university lectures',
      count: 10,
      cards: false,
    });
    // A lighter year at 24 minutes: no whole class period, so neither shows a unit.
    const short = at(light(), 24);
    expect(selectMinutes(short).ticket).toBeNull();
    expect(selectMinutesPage(short).units).toBeNull();
    // And at 150 minutes, the letter's three numbered cards.
    expect(selectMinutesPage(at(light(), 150)).units).toMatchObject({ count: 3, cards: true });
    // And at 4 and 8, the letter's one row of cards, on both.
    for (const minutes of [200, 400]) {
      const l = at(light(), minutes);
      expect(selectMinutesPage(l).units).toMatchObject({
        count: selectMinutes(l).ticket!.count,
        cards: true,
      });
      expect(selectMinutes(l).ticket!.cards).toBe(true);
    }
  });

  it('draws a lighter year of 8 periods as one row of eight numbered cards', () => {
    const l = light();
    renderPages({ ...l, figures: { ...l.figures, minutes: 400 } }, ['minutes']);
    const row = screen.getByRole('img', { name: 'The same time as 8 class periods' });
    expect(row.children).toHaveLength(8);
    expect(row.style.gridTemplateColumns).toBe('repeat(8, 1fr)');
  });

  it("names the unit as the letter's ticket does: lectures (V2), class periods whole (V3)", () => {
    expect(selectMinutesPage(goodness()).units?.heading).toBe('lectures');
    expect(selectMinutesPage(muhammad()).units?.heading).toBe('class periods');
    renderPages(goodness(), ['minutes']);
    expect(screen.getByText('The same time, in lectures')).toBeInTheDocument();
  });

  it('says the cards are the mentor’s own time, by name', () => {
    const l = muhammad();
    renderPages(l, ['minutes']);
    expect(
      screen.getByText(new RegExp(`of ${possessive(l.mentor.firstName)} own`)),
    ).toBeInTheDocument();
  });
});

describe('page 3, mentees', () => {
  it('says who came back only when someone did', () => {
    const l = active();
    renderPages(l, ['reach']);
    expect(screen.getByText(`${l.figures.returning} came back`)).toBeInTheDocument();
  });

  it('hides the line at no returners', () => {
    const l = active();
    renderPages({ ...l, figures: { ...l.figures, returning: 0 } }, ['reach']);
    expect(screen.queryByText(/came back/)).not.toBeInTheDocument();
  });

  it('names the mentor, never "you"', () => {
    const l = light();
    renderPages(l, ['reach']);
    expect(screen.getByText(new RegExp(`trusted ${l.mentor.firstName} with`))).toBeInTheDocument();
  });
});

describe('page 4, consistency', () => {
  it('top-aligns the calendar months (the letter keeps its baseline)', () => {
    renderPages(light(), ['consistency']);
    expect(screen.getByRole('img', { name: /sessions by date/ })).toHaveAttribute(
      'data-align',
      'top',
    );
  });

  it('draws twelve bars when month_view is bars', () => {
    renderPages(active(), ['consistency']);
    expect(screen.getByRole('img', { name: /sessions by month/ })).toBeInTheDocument();
  });

  it('draws the calendar when month_view is calendar', () => {
    const l = light();
    renderPages(l, ['consistency']);
    expect(
      screen.getByRole('img', {
        name: new RegExp(`^${possessive(l.mentor.firstName)} sessions by date`),
      }),
    ).toBeInTheDocument();
  });
});

describe('page 5, rhythm', () => {
  const face = (c: HTMLElement) => c.querySelector('[data-face]')?.getAttribute('data-face');

  it('colours the stamp by the day: mint midweek (V2), gold at the weekend (V3)', () => {
    const l = goodness();
    const { container, unmount } = renderPages(l, ['rhythm']);
    expect(face(container)).toBe('mint');
    unmount();
    const r = renderPages({ ...l, figures: { ...l.figures, favouriteDay: 7 } }, ['rhythm']);
    expect(face(r.container)).toBe('gold');
  });

  it('ends on "That makes {First} a {stamp}."', () => {
    const l = active();
    renderPages(l, ['rhythm']);
    const stamp = l.content.stamps.find((s) => s.slot === 3)!;
    const line = screen.getByText(
      new RegExp(`^That makes ${l.mentor.firstName} ${articleFor(stamp.name)}`),
    );
    expect(line).toHaveTextContent(`${stamp.name}.`);
  });

  it('one session: the day, with no count or share', () => {
    const l = goodness();
    const one = {
      ...l,
      figures: {
        ...l.figures,
        favouriteDay: 7,
        favouriteDayPct: 100,
        weekdays: [0, 0, 0, 0, 0, 0, 1],
      },
    };
    renderPages(one, ['rhythm']);
    expect(
      screen.getByText(`${possessive(l.mentor.firstName)} session this year was on a Sunday.`),
    ).toBeInTheDocument();
    expect(screen.queryByText(/100%/)).not.toBeInTheDocument();
  });
});

describe('the pages speak about the mentor, never to them', () => {
  it.each([
    ['goodness', goodness],
    ['muhammad', muhammad],
    ['active', active],
    ['light', light],
  ])('%s: no "you" or "your" on any page', (_n, letter) => {
    const { container } = renderPages(letter(), ALL_KEYS);
    expect(container.textContent).not.toMatch(/\byou(r)?\b/i);
  });
});

describe('no mentee name reaches a carousel page', () => {
  // A sentinel no real word contains: if any page drew a quote's first name, it shows.
  const SENTINEL = 'Qzxmentee';
  const named = (l: WrapLetter): WrapLetter => ({
    ...l,
    content: {
      ...l.content,
      quotes: l.content.quotes.map((q) => ({ ...q, firstName: SENTINEL })),
      carouselQuote: l.content.carouselQuote && { ...l.content.carouselQuote, firstName: SENTINEL },
    },
  });

  it.each([
    ['goodness', goodness],
    ['muhammad', muhammad],
    ['active', active],
    ['light', light],
  ])('%s: every page, every label', (_n, letter) => {
    const l = named(letter());
    expect(l.content.quotes.length).toBeGreaterThan(0);
    const { container } = renderPages(l, ALL_KEYS);
    // The rating page drew its quote, so the guard is tested, not skipped.
    if (l.figures.rating && l.content.carouselQuote)
      expect(screen.getByText('A mentee')).toBeInTheDocument();
    expect(container.innerHTML).not.toContain(SENTINEL);
  });
});

describe('every page sits on a named ground', () => {
  it('each registered page has a ground the frame colours', () => {
    const grounds: CarouselGround[] = [
      'blue',
      'blueDeep',
      'mint',
      'blueTint',
      'violet',
      'forest',
      'mintTint',
      'paper',
      'gold',
      'navy',
    ];
    for (const def of Object.values(CAROUSEL_2026)) expect(grounds).toContain(def.ground);
  });
});

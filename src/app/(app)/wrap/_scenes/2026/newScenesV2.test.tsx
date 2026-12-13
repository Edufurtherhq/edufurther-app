import { render, screen } from '@testing-library/react';
import { active, dayTie, light, mockCtl } from './sceneTestKit';
import { selectReviews } from './rating/ratingFrame';
import { RatingScene } from './rating/RatingScene';
import { returningFrame, selectReturning } from './returning/returningFrame';
import { ReturningScene } from './returning/ReturningScene';
import { selectStamp } from './stamp/stampView';
import { selectStamps, stampPlaces, stampsFrame } from './stamps/stampsFrame';
import { StampsScene } from './stamps/StampsScene';

/** Contract v2's three new scenes (no design yet): returning, reviews, stamps. */

describe('returning', () => {
  it('says how many came back, with a gold figure each', () => {
    const view = selectReturning(active());
    expect(view).toEqual({ returning: 6 });
    const { container } = render(<ReturningScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('6 mentees came back for more sessions with you.')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-gold]')).toHaveLength(6);
  });

  it('starts from nothing and caps the row at 21', () => {
    expect(returningFrame(0, { returning: 3 }).count).toBe(0);
    expect(returningFrame(1, { returning: 30 })).toMatchObject({ count: 30, glow: true });
    expect(returningFrame(1, { returning: 30 }).people).toHaveLength(21);
  });
});

describe('reviews', () => {
  it('stacks up to three, newest first, with stars, a date and the mentee’s first name when there is one', () => {
    const view = selectReviews(active());
    expect(view.rating).toBeNull();
    render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('3 mentees wrote you reviews.')).toBeInTheDocument();
    const cards = screen.getAllByRole('button');
    expect(cards).toHaveLength(3);
    expect(screen.getAllByRole('img', { name: 'Rated 5 out of 5' })).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'Rated 4 out of 5' })).toBeInTheDocument();
    expect(screen.getByText('28 Nov 2026')).toBeInTheDocument();
    // The private letter names the reviewer; a review with no name shows none.
    expect(cards[0]).toHaveTextContent('Kemi');
    expect(cards[2]).toHaveTextContent('Ifeoma');
    expect(cards[1]).not.toHaveTextContent(/Kemi|Ifeoma|A mentee/);
    expect(screen.queryByText('A mentee')).toBeNull();
  });

  it('reviews sent before ids land still stack, keyed by place and date', () => {
    const view = selectReviews(active());
    view.reviews = view.reviews.map((r) => ({ ...r, id: null }));
    render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('a review written before stars existed shows its date and no stars, never "0 out of 5"', () => {
    const view = selectReviews(active());
    view.reviews = view.reviews.map((r, i) => (i === 0 ? { ...r, stars: null } : r));
    render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    const [first] = screen.getAllByRole('button');
    expect(first).toHaveTextContent('28 Nov 2026');
    expect(first!.querySelector('[role="img"]')).toBeNull();
    expect(screen.queryByRole('img', { name: /Rated 0/ })).toBeNull();
  });

  it('one review is shown whole, not as a button', () => {
    render(<RatingScene t={1} reduced view={selectReviews(light())} ctl={mockCtl()} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/rewrite my personal statement/)).toBeInTheDocument();
    expect(screen.getByText('A mentee wrote you a review.')).toBeInTheDocument();
  });
});

describe('stamps', () => {
  it('collects every stamp on the envelope and reads them as a list', () => {
    const view = selectStamps(active());
    expect(view.stamps.map((s) => s.name)).toEqual([
      'Founding Mentor',
      'First Light',
      'Midweek MVP',
    ]);
    render(<StampsScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(
      screen.getByText('Your stamps: Founding Mentor, First Light, Midweek MVP.'),
    ).toBeInTheDocument();
  });

  it('drops them one by one, all at rest by the end', () => {
    const early = stampsFrame(0.3, 3);
    expect(early.drops[0]!.opacity).toBeGreaterThan(0);
    expect(early.drops[2]!.opacity).toBe(0);
    const end = stampsFrame(1, 3);
    expect(end.drops.every((d) => d.opacity === 1 && d.rotate === 0)).toBe(true);
  });

  // Backend drops rhythm and its day stamp when the year has no clear top day
  // or under three sessions: two stamps (joining, activity), or one.
  const withStamps = (n: number) => {
    const l = active();
    return { ...l, content: { ...l.content, stamps: l.content.stamps.slice(0, n) } };
  };

  it('two stamps: both on the envelope, counted as two everywhere', () => {
    const l = withStamps(2);
    const view = selectStamps(l);
    expect(view.stamps.map((s) => s.name)).toEqual(['Founding Mentor', 'First Light']);
    expect(selectStamp(l, 1)?.of).toBe(2);
    expect(selectStamp(l, 2)?.of).toBe(2);
    expect(selectStamp(l, 3)).toBeNull();
    render(<StampsScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('Your stamps: Founding Mentor, First Light.')).toBeInTheDocument();
  });

  it('fewer stamps keep the three-stamp step and sit centred on the front', () => {
    const centre = (ps: { x: number }[]) => (ps[0]!.x + ps[ps.length - 1]!.x) / 2;
    const three = stampPlaces(3);
    expect(stampPlaces(2).map((p) => p.x)).toEqual([69, 171]);
    expect(stampPlaces(1).map((p) => p.x)).toEqual([120]);
    for (const n of [1, 2]) expect(centre(stampPlaces(n))).toBe(centre(three));
    expect(stampPlaces(5)).toHaveLength(3);
  });

  it('one stamp: alone in the middle', () => {
    const view = selectStamps(withStamps(1));
    render(<StampsScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('Your stamps: Founding Mentor.')).toBeInTheDocument();
  });

  it('a day tie keeps the day stamp with no rhythm scene: numbered among the revealed, still on the envelope', () => {
    const l = dayTie();
    expect(l.content.stamps).toHaveLength(3);
    expect(l.scenes).not.toContain('rhythm');
    // Revealed one by one: member since (1) and consistency (2) only.
    expect(selectStamp(l, 1)).toMatchObject({ n: 1, of: 2 });
    expect(selectStamp(l, 2)).toMatchObject({ n: 2, of: 2 });
    const view = selectStamps(l);
    expect(view.stamps.map((s) => s.name)).toEqual([
      'Founding Mentor',
      'First Light',
      'Midweek MVP',
    ]);
    render(<StampsScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(
      screen.getByText('Your stamps: Founding Mentor, First Light, Midweek MVP.'),
    ).toBeInTheDocument();
  });

  it('with rhythm, all three are revealed and numbered of 3', () => {
    expect(selectStamp(active(), 3)).toMatchObject({ n: 3, of: 3 });
  });
});

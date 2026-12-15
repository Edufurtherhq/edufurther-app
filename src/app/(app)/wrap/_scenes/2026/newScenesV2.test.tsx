import { render, screen } from '@testing-library/react';
import { active, light, mockCtl } from './sceneTestKit';
import { selectReviews } from './rating/ratingFrame';
import { RatingScene } from './rating/RatingScene';

/** Contract v2's reviews scene, in rating's place. */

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

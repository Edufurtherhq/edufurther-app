import { fireEvent, render, screen } from '@testing-library/react';
import { goodness, mockCtl, muhammad } from '../sceneTestKit';
import { RatingScene } from './RatingScene';
import { selectRating } from './ratingFrame';

describe('RatingScene', () => {
  it('names the rating and its count, and opens a note on tap', () => {
    const ctl = mockCtl();
    render(<RatingScene t={1} reduced view={selectRating(goodness())} ctl={ctl} />);
    expect(
      screen.getByRole('img', { name: 'Rated 5.0 out of 5 from 4 reviews' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading')).toHaveTextContent('Your mentees had kind words for you.');
    const note = screen.getByRole('button', { name: /Blessing/ });
    expect(note).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(note);
    expect(note).toHaveAttribute('aria-expanded', 'true');
  });

  it('a single note is shown whole, not a button, with its year', () => {
    render(<RatingScene t={1} reduced view={selectRating(muhammad())} ctl={mockCtl()} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('heading')).toHaveTextContent('Your mentee had kind words for you.');
    expect(screen.getByText('Mentee review · 2026')).toBeInTheDocument();
  });

  it('renders a note as plain text, markup and all', () => {
    const view = selectRating(goodness());
    view.quotes = [{ ...view.quotes[0]!, text: '<b>bold</b> & <script>x</script>' }];
    const { container } = render(<RatingScene t={1} reduced view={view} ctl={mockCtl()} />);
    expect(container.querySelector('b, script')).toBeNull();
    expect(screen.getByText('<b>bold</b> & <script>x</script>')).toBeInTheDocument();
  });

  it('plays a flutter as each note lands, not under reduced motion', () => {
    const ctl = mockCtl();
    const view = selectRating(goodness());
    const { rerender } = render(<RatingScene t={0.4} reduced={false} view={view} ctl={ctl} />);
    rerender(<RatingScene t={1} reduced={false} view={view} ctl={ctl} />);
    expect(ctl.cue).toHaveBeenCalledTimes(3);
    const quiet = mockCtl();
    const r = render(<RatingScene t={0} reduced view={view} ctl={quiet} />);
    r.rerender(<RatingScene t={1} reduced view={view} ctl={quiet} />);
    expect(quiet.cue).not.toHaveBeenCalled();
  });
});

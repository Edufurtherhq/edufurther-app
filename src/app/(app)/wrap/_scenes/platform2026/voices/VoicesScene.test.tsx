import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { VoicesScene } from './VoicesScene';
import type { VoicesView } from './voicesFrame';

const VIEW: VoicesView = {
  year: 2026,
  rating: { value: 4.7, count: 37 },
  quotes: ['First words.', 'Second words.', 'Third words.'],
};

describe('VoicesScene', () => {
  it('reads as one heading with the rating and every quote, signed “A mentee”', () => {
    render(<VoicesScene t={1} reduced={false} view={VIEW} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'In their words. An average rating of 4.7 out of 5, from 37 reviews. “First words.” A mentee, 2026. “Second words.” A mentee, 2026. “Third words.” A mentee, 2026.',
    );
    expect(screen.getByText('4.7')).toBeInTheDocument();
    expect(screen.getByText('average rating · 37 reviews')).toBeInTheDocument();
    expect(screen.getAllByText('A mentee, 2026')).toHaveLength(3);
  });

  it('shows the last quote at rest, the others gone', () => {
    render(<VoicesScene t={1} reduced={false} view={VIEW} ctl={mockCtl()} />);
    const quote = (s: string) => screen.getByText(s).parentElement!;
    expect(quote('Third words.')).toHaveStyle({ opacity: '1' });
    expect(quote('First words.')).toHaveStyle({ opacity: '0' });
  });

  it('reduced motion: the rating in full, the quotes in turn through the reading time', () => {
    const { rerender } = render(
      <VoicesScene t={0} reduced dwell={0} view={VIEW} ctl={mockCtl()} />,
    );
    expect(screen.getByText('4.7')).toBeInTheDocument();
    expect(screen.getByText('First words.').parentElement!).toHaveStyle({ opacity: '1' });
    rerender(<VoicesScene t={0} reduced dwell={0.5} view={VIEW} ctl={mockCtl()} />);
    expect(screen.getByText('Second words.').parentElement!).toHaveStyle({ opacity: '1' });
    expect(screen.getByText('First words.').parentElement!).toHaveStyle({ opacity: '0' });
  });

  it('with no rating, only the words; one review in the singular', () => {
    const { rerender } = render(
      <VoicesScene t={1} reduced view={{ ...VIEW, rating: null }} ctl={mockCtl()} />,
    );
    expect(screen.queryByText(/average rating/)).toBeNull();
    rerender(
      <VoicesScene
        t={1}
        reduced
        view={{ ...VIEW, rating: { value: 5, count: 1 } }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.getByText('average rating · 1 review')).toBeInTheDocument();
  });
});

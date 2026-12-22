import { render, screen } from '@testing-library/react';
import { StarRow } from './StarRow';

describe('StarRow', () => {
  it('is one image named for the rating, never five stars read one by one', () => {
    render(<StarRow rating={4} label="Rated 4 out of 5" />);
    const row = screen.getByRole('img', { name: 'Rated 4 out of 5' });
    expect(row.querySelectorAll('.star')).toHaveLength(5);
    row.querySelectorAll('.star').forEach((s) => expect(s).toHaveAttribute('aria-hidden'));
  });

  it('lights whole stars, rounding the rating', () => {
    const { container, rerender } = render(<StarRow rating={4.6} label="4.6 out of 5" />);
    const lit = () =>
      [...container.querySelectorAll('.star')].filter((s) =>
        /on/.test(s.getAttribute('class') ?? ''),
      ).length;
    expect(lit()).toBe(5);
    rerender(<StarRow rating={3.4} label="3.4 out of 5" />);
    expect(lit()).toBe(3);
  });

  it('without a label it is hidden, for a wrapper that already names the rating', () => {
    const { container } = render(<StarRow rating={5} size={10} offTone="subtle" />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});

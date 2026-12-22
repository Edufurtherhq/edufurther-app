import { render } from '@testing-library/react';
import { Star } from './Star';

describe('Star', () => {
  it('is decorative and sized from its prop', () => {
    const { container } = render(<Star size={10} />);
    const star = container.firstElementChild as HTMLElement;
    expect(star).toHaveAttribute('aria-hidden', 'true');
    expect(star.style.getPropertyValue('--star-size')).toBe('10px');
  });

  it('takes the caller’s class for its colour', () => {
    const { container } = render(<Star className="on" />);
    expect(container.firstElementChild).toHaveClass('star', 'on');
  });
});

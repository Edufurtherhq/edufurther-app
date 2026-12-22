import { render } from '@testing-library/react';
import { TickRing } from './TickRing';

describe('TickRing', () => {
  it('is decorative and empty until done', () => {
    const { container } = render(<TickRing done={false} />);
    const ring = container.firstElementChild as HTMLElement;
    expect(ring).toHaveAttribute('aria-hidden');
    expect(ring).toBeEmptyDOMElement();
  });

  it('draws a tick once done, smaller in the sm size', () => {
    const { container, rerender } = render(<TickRing done />);
    expect(container.firstElementChild?.childElementCount).toBe(1);
    rerender(<TickRing done size="sm" />);
    expect(container.firstElementChild?.className).toMatch(/sm/);
  });
});

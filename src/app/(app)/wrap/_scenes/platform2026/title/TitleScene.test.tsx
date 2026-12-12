import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { TitleScene } from './TitleScene';

const view = { year: 2026, head: '20', tail: '26' };

describe('TitleScene', () => {
  it('reads as one heading; the drawn year is hidden from screen readers', () => {
    render(<TitleScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'EduFurther presents 2026 Wrapped. A year of getting further, together.',
    );
    expect(screen.getByText('26')).toHaveAttribute('aria-hidden', 'true');
  });

  it('reduced motion: the last frame at once, and the stripe still', () => {
    const { container } = render(<TitleScene t={0} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('Wrapped.')).toHaveStyle({ opacity: '1' });
    expect(screen.getByText('20').style.transform).toBe('translateX(0.0px)');
    expect(container.querySelector('[class*="drift"]')).toBeNull();
  });
});

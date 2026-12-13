import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { RhythmScene } from './RhythmScene';

const view = { weekdays: [42, 38, 50, 44, 36, 100, 60], favouriteDay: 6, busiestMonth: 2 };

describe('RhythmScene', () => {
  it('reads as one heading; the drawing is hidden from screen readers', () => {
    const { container } = render(<RhythmScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Our rhythm. Saturdays were for mentoring. And February was our busiest month.',
    );
    expect(screen.getByText('Saturdays')).toBeInTheDocument();
    expect(screen.getByText('February')).toBeInTheDocument();
    expect(screen.getByText('Saturdays').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(container.querySelectorAll('[style*="scaleY"]')).toHaveLength(7);
  });

  it('draws the bars against the busiest day and lights the favourite one', () => {
    const { container } = render(<RhythmScene t={1} reduced view={view} ctl={mockCtl()} />);
    const bars = [...container.querySelectorAll<HTMLElement>('[style*="scaleY"]')];
    expect(bars.map((b) => b.style.height)).toEqual([
      '42%',
      '38%',
      '50%',
      '44%',
      '36%',
      '100%',
      '60%',
    ]);
    // Only Saturday's bar has its own (gold) class beside the bar's.
    const classes = bars.map((b) => b.className.split(' ').length);
    expect(classes).toEqual([1, 1, 1, 1, 1, 3, 1]);
  });

  it('reduced motion: the last frame at once', () => {
    const { container } = render(<RhythmScene t={0} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('February').parentElement!.parentElement).toHaveStyle({
      opacity: '1',
    });
    const bars = [...container.querySelectorAll<HTMLElement>('[style*="scaleY"]')];
    expect(bars.every((b) => b.style.transform === 'scaleY(1.000)')).toBe(true);
  });
});

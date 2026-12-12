import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { SessionsScene } from './SessionsScene';

const view = {
  year: 2026,
  booked: 5218,
  earlier: 2905,
  earlierLabel: '2024–25',
  sharePct: 61,
  avgMinutes: 42,
  cells: { earlier: 154, year: 276 },
};

describe('SessionsScene', () => {
  it('reads as one heading; the drawing is hidden from screen readers', () => {
    const { container } = render(
      <SessionsScene t={1} reduced={false} view={view} ctl={mockCtl()} />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      '5,218 sessions booked in 2026: 61% of every session ever booked on EduFurther. The average session was 42 minutes. Focused time, helping someone take their next step abroad.',
    );
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    // 430 cells, earlier years first.
    const grid = screen.getByText('2024–25').parentElement!.previousElementSibling!;
    expect(grid.children).toHaveLength(430);
  });

  it('shrinks a four-digit count to the design’s three-digit width', () => {
    const { container } = render(
      <SessionsScene t={1} reduced={false} view={view} ctl={mockCtl()} />,
    );
    const count = container.querySelector<HTMLElement>('[style*="--wrap-fit"]')!;
    expect(count).toHaveTextContent('5,218');
    expect(Number(count.style.getPropertyValue('--wrap-fit'))).toBeCloseTo(3 / 4.6);
  });

  it('reduced motion: the last frame at once (the clock)', () => {
    render(<SessionsScene t={0} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('in the average session.')).toHaveStyle({ opacity: '1' });
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('draws no earlier-years key without earlier years', () => {
    render(
      <SessionsScene
        t={1}
        reduced
        view={{ ...view, earlier: 0, earlierLabel: null, cells: { earlier: 0, year: 430 } }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.queryByText('2024–25')).toBeNull();
    expect(screen.getByText('2026')).toBeInTheDocument();
  });
});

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
      '5,218 sessions booked in 2026: 61% of every session ever booked on EduFurther. The average session was 42 minutes. Focused time, helping someone move their applications forward.',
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

  it('reduced motion: each phase still, the booked count first, then the average', () => {
    const opacityOf = (text: string) => {
      let o = 1;
      for (let e: HTMLElement | null = screen.getByText(text); e; e = e.parentElement)
        o *= Number(e.style.opacity || 1);
      return o;
    };
    const { rerender } = render(
      <SessionsScene t={1} reduced dwell={0} view={view} ctl={mockCtl()} />,
    );
    // Phase A at rest: the count, its line and the share, no clock yet.
    expect(screen.getByText('5,218', { exact: false })).toBeInTheDocument();
    expect(opacityOf('sessions booked in 2026.')).toBe(1);
    expect(opacityOf('61%')).toBe(1);
    expect(opacityOf('in the average session.')).toBe(0);
    // Half way through the reading time it cuts to phase B at rest.
    rerender(<SessionsScene t={1} reduced dwell={0.6} view={view} ctl={mockCtl()} />);
    expect(opacityOf('in the average session.')).toBe(1);
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(opacityOf('sessions booked in 2026.')).toBe(0);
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

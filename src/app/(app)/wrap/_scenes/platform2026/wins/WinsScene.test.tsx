import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { WinsScene } from './WinsScene';

describe('WinsScene', () => {
  it('reads as one heading; the drawing is hidden from screen readers', () => {
    const { container } = render(
      <WinsScene
        t={1}
        reduced={false}
        view={{ wins: 8, line: 'Eight futures, officially unlocked.', year: 2026 }}
        ctl={mockCtl()}
      />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'The ones that count. 8 admissions & scholarships won. Eight futures, officially unlocked.',
    );
    expect(screen.getAllByText('2026 win')).toHaveLength(8);
    const count = container.querySelector<HTMLElement>('[style*="--wrap-fit"]')!;
    expect(count).toHaveTextContent('8');
    expect(count).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws eight stamps at most, and its own caption with no line from the team', () => {
    render(
      <WinsScene t={1} reduced view={{ wins: 318, line: null, year: 2026 }} ctl={mockCtl()} />,
    );
    expect(screen.getAllByText('2026 win')).toHaveLength(8);
    expect(screen.getByText('318 futures, officially unlocked.')).toBeInTheDocument();
  });

  it('says one win in the singular', () => {
    render(<WinsScene t={1} reduced view={{ wins: 1, line: null, year: 2026 }} ctl={mockCtl()} />);
    expect(screen.getAllByText('2026 win')).toHaveLength(1);
    expect(screen.getByText('1 future, officially unlocked.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      '1 admission or scholarship won.',
    );
  });

  it('reduced motion: the last frame at once', () => {
    render(<WinsScene t={0} reduced view={{ wins: 8, line: null, year: 2026 }} ctl={mockCtl()} />);
    expect(screen.getByText('8 futures, officially unlocked.')).toHaveStyle({ opacity: '1' });
    const stamp = screen.getAllByText('2026 win')[0]!.closest<HTMLElement>('[style*="rotate"]')!;
    expect(stamp).toHaveStyle({ opacity: '1' });
  });
});

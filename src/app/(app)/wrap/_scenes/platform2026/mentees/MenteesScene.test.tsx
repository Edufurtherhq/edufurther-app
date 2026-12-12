import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { MenteesScene } from './MenteesScene';

const view = { year: 2026, mentees: 2184, people: 100 };

describe('MenteesScene', () => {
  it('reads as one heading; the drawn count and field are hidden from screen readers', () => {
    const { container } = render(
      <MenteesScene t={1} reduced={false} view={view} ctl={mockCtl()} />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      '2,184 mentees served in 2026. Students got one step closer to studying abroad, one conversation at a time.',
    );
    const count = container.querySelector<HTMLElement>('[style*="--wrap-fit"]')!;
    expect(count).toHaveTextContent('2,184');
    expect(count).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('svg')).toHaveLength(100);
  });

  it('shrinks a four-digit count to the design’s three-digit width', () => {
    const { container } = render(
      <MenteesScene t={1} reduced={false} view={view} ctl={mockCtl()} />,
    );
    const count = container.querySelector<HTMLElement>('[style*="--wrap-fit"]')!;
    expect(Number(count.style.getPropertyValue('--wrap-fit'))).toBeCloseTo(3 / 4.6);
  });

  it('reduced motion: the last frame at once', () => {
    render(
      <MenteesScene t={0} reduced view={{ year: 2026, mentees: 40, people: 40 }} ctl={mockCtl()} />,
    );
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('One conversation at a time.')).toHaveStyle({ opacity: '1' });
  });
});

import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { JourneysScene } from './JourneysScene';

const view = {
  headline: 'Mentees from across Africa…',
  origins: ['Nigeria', 'Ghana'],
  destinations: ['United Kingdom', 'Canada'],
};

describe('JourneysScene', () => {
  it('reads as one heading; the drawing is hidden from screen readers', () => {
    render(<JourneysScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Mentees from across Africa: Nigeria and Ghana. They set their sights on the world: United Kingdom and Canada.',
    );
    expect(screen.getByText('Africa…')).toBeInTheDocument();
    expect(screen.getByText('Nigeria')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('United Kingdom')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws a path per country, and only the countries there are', () => {
    const { container } = render(
      <JourneysScene
        t={1}
        reduced
        view={{ ...view, origins: [], destinations: ['Germany'] }}
        ctl={mockCtl()}
      />,
    );
    expect(container.querySelectorAll('path')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Mentees from across Africa. They set their sights on the world: Germany.',
    );
  });

  it('reduced motion: the last frame at once, without the travelling dots', () => {
    const { container, rerender } = render(
      <JourneysScene t={0} reduced view={view} ctl={mockCtl()} />,
    );
    expect(screen.getByText('Canada')).toHaveStyle({ opacity: '1' });
    expect(container.querySelectorAll('path[stroke-dashoffset="0.000"]')).toHaveLength(4);
    expect(container.querySelectorAll('circle[r="3.5"]')).toHaveLength(0);
    rerender(<JourneysScene t={0.6} reduced={false} view={view} ctl={mockCtl()} />);
    expect(container.querySelectorAll('circle[r="3.5"]')).toHaveLength(4);
  });
});

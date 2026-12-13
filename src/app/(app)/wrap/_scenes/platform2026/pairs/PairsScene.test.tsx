import { render, screen } from '@testing-library/react';
import { mockCtl } from '../../2026/sceneTestKit';
import { network } from './network';
import { PairsScene } from './PairsScene';

const view = { mentors: 17, mentees: 100, pairs: 113, net: network(17, 100, 113) };

describe('PairsScene', () => {
  it('reads as one heading; the network is hidden from screen readers', () => {
    const { container } = render(<PairsScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      '113 mentor–mentee pairs matched, between 17 mentors and 100 mentees. Every line, a conversation that moved someone forward.',
    );
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg.querySelectorAll('line')).toHaveLength(113);
  });

  it('draws the lines out by transform only', () => {
    const { container } = render(<PairsScene t={0} reduced={false} view={view} ctl={mockCtl()} />);
    const line = container.querySelector('line')!;
    expect(line.getAttribute('transform')).toMatch(/scale\(0\.000 1\)$/);
    expect(line).not.toHaveAttribute('stroke-dashoffset');
  });

  it('reduced motion: the last frame at once', () => {
    render(<PairsScene t={0} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getByText('113')).toBeInTheDocument();
    expect(screen.getByText('Every line, a conversation that moved someone forward.')).toHaveStyle({
      opacity: '1',
    });
  });
});

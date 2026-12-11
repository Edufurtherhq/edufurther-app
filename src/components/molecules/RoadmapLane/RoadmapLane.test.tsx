import { render, screen, within } from '@testing-library/react';
import { RoadmapLane } from './RoadmapLane';

const items = [
  { key: 'a', title: 'Help centre', summary: 'How-tos with short videos.' },
  { key: 'b', title: 'Support chat', summary: '' },
];

describe('RoadmapLane', () => {
  it('is a region named by its status pill, with a count and an item per card', () => {
    render(<RoadmapLane label="In progress" tone="success" items={items} />);
    const lane = screen.getByRole('region', { name: 'In progress' });
    expect(
      within(lane).getByRole('heading', { level: 3, name: 'In progress' }),
    ).toBeInTheDocument();
    expect(within(lane).getByText('In progress')).toHaveClass('success');
    expect(within(lane).getByText('2 items')).toBeInTheDocument();
    const rows = within(lane).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual([
      'Help centreHow-tos with short videos.',
      'Support chat',
    ]);
  });

  it('one item reads "1 item"', () => {
    render(<RoadmapLane label="Planned" tone="progress" items={items.slice(0, 1)} />);
    expect(screen.getByText('1 item')).toBeInTheDocument();
  });
});

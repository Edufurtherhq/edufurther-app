import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionStatusTiles } from './SessionStatusTiles';
import { counts } from './sessionTestFixtures';

describe('SessionStatusTiles', () => {
  it('eight toggles in order, the selected one pressed', () => {
    render(
      <SessionStatusTiles
        counts={counts}
        notes={{ pending: { text: '3 expire within 2 h', tone: 'warning' } }}
        selected="noShow"
        onSelect={() => {}}
      />,
    );
    const group = screen.getByRole('group', { name: 'Filter sessions by status' });
    const tiles = Array.from(group.querySelectorAll('button'));
    expect(tiles.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Awaiting approval: 3. 3 expire within 2 h',
      'Upcoming: 12',
      'Completed: 140',
      'No-show: 9',
      'Expired: 21',
      'Canceled: 17',
      'Declined: 6',
      'Withdrawn: 4',
    ]);
    expect(screen.getByRole('button', { name: 'No-show: 9' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Upcoming: 12' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByText('3 expire within 2 h')).toHaveClass('noteWarning');
  });

  it('pressing a tile selects it; pressing the selected one clears the filter', async () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <SessionStatusTiles counts={counts} selected={null} onSelect={onSelect} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Completed: 140' }));
    expect(onSelect).toHaveBeenLastCalledWith('completed');
    rerender(<SessionStatusTiles counts={counts} selected="completed" onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'Completed: 140' }));
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it('loading holds the tiles’ place with no zeros; failed draws nothing', () => {
    const { container, rerender } = render(
      <SessionStatusTiles counts={null} loading selected={null} onSelect={() => {}} />,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
    expect(screen.getByText('Loading session counts')).toBeInTheDocument();
    expect(container.querySelectorAll('[aria-hidden]')).toHaveLength(8);
    rerender(<SessionStatusTiles counts={null} selected={null} onSelect={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

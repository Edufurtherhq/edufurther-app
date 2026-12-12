import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { REGISTRY_2026 } from '../registry';
import { goodness, mockCtl } from '../sceneTestKit';
import { ContentsScene } from './ContentsScene';
import { selectContents } from './contentsView';

const view = selectContents(goodness(), REGISTRY_2026);

describe('ContentsScene', () => {
  it('a tile jumps to its scene, with a tap', async () => {
    const ctl = mockCtl();
    render(<ContentsScene t={0} reduced view={view} ctl={ctl} />);
    await userEvent.click(screen.getByRole('button', { name: 'Go to Mentees mentored' }));
    expect(ctl.goTo).toHaveBeenCalledWith('reach');
    expect(ctl.cue).toHaveBeenCalledWith('softTap');
  });

  it('reduced motion rests on the grid: every tile reachable', () => {
    render(<ContentsScene t={0} reduced view={view} ctl={mockCtl()} />);
    expect(screen.getAllByRole('button')).toHaveLength(9);
    expect(screen.getByRole('heading', { name: 'A few things worth looking back on' })).toBeInTheDocument();
  });

  it('tiles not yet in are not reachable, the break is read', () => {
    render(<ContentsScene t={0.1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByText('Before we begin')).toBeInTheDocument();
    expect(screen.getByText('2026.')).toBeInTheDocument();
  });
});

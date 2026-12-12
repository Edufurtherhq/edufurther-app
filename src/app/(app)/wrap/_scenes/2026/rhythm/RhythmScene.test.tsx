import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { SceneControls } from '../../../_engine/types';
import { RhythmScene } from './RhythmScene';
import type { RhythmView } from './rhythmFrame';

const view: RhythmView = {
  favouriteDay: 3,
  favouriteDayPct: 33,
  weekdays: [6, 5, 12, 5, 4, 2, 2],
  stamp: {
    slot: 3,
    of: 3,
    name: 'Midweek Ally',
    sub: 'Wednesday · 33%',
    caption1: 'Right in the middle of a busy week, you made time.',
    caption2: null,
  },
};

const controls = (): SceneControls => ({
  setMode: vi.fn(),
  next: vi.fn(),
  goTo: vi.fn(),
  cue: vi.fn(),
  cueState: vi.fn(),
  firstTap: vi.fn(),
  toast: vi.fn(),
  answer: vi.fn(),
  saveGoals: vi.fn(),
  seal: vi.fn(),
});

describe('RhythmScene', () => {
  it('asks with seven named day buttons', () => {
    render(<RhythmScene t={1} reduced={false} view={view} ctl={controls()} />);
    expect(screen.getByRole('heading', { name: /which day did you mentor the most/i })).toBeInTheDocument();
    const days = screen.getAllByRole('button');
    expect(days.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
  });

  it('a wrong pick restarts the timeline on the answer and records the ISO day', async () => {
    const ctl = controls();
    render(<RhythmScene t={1} reduced={false} view={view} ctl={ctl} />);
    await userEvent.click(screen.getByRole('button', { name: 'Friday' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: true });
    expect(ctl.setMode).toHaveBeenCalledWith('timeline', 12000);
    expect(ctl.answer).toHaveBeenCalledWith(5);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByText('You guessed Friday. Close, but…').length).toBeGreaterThan(0);
    expect(screen.getByText('Wednesday.')).toBeInTheDocument();
  });

  it('a right pick is not wrong', async () => {
    const ctl = controls();
    render(<RhythmScene t={1} reduced={false} view={view} ctl={ctl} />);
    await userEvent.click(screen.getByRole('button', { name: 'Wednesday' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: false });
    expect(screen.getAllByText('You guessed it. Of course you did.').length).toBeGreaterThan(0);
  });
});

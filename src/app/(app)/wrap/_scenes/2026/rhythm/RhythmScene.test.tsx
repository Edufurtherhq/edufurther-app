import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockCtl } from '../sceneTestKit';
import { RhythmScene } from './RhythmScene';
import type { RhythmView } from './rhythmFrame';

const view: RhythmView = {
  favouriteDay: 3,
  favouriteDayPct: 33,
  weekdays: [6, 5, 12, 5, 4, 2, 2],
  stamp: {
    slot: 3,
    key: 'midweek_mvp',
    n: 3,
    of: 3,
    name: 'Midweek Ally',
    sub: 'Wednesday · 33%',
    caption1: 'Right in the middle of a busy week, you made time.',
    caption2: null,
    icon: null,
  },
  dayGuess: true,
};

describe('RhythmScene', () => {
  it('asks with seven named day buttons', () => {
    render(<RhythmScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(
      screen.getByRole('heading', { name: /which day did you mentor the most/i }),
    ).toBeInTheDocument();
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
    const ctl = mockCtl();
    render(<RhythmScene t={1} reduced={false} view={view} ctl={ctl} />);
    await userEvent.click(screen.getByRole('button', { name: 'Friday' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: true });
    expect(ctl.setMode).toHaveBeenCalledWith('timeline', 12000);
    expect(ctl.answer).toHaveBeenCalledWith(5, { correct: false });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByText('You guessed Friday. Close, but…').length).toBeGreaterThan(0);
    expect(screen.getByText('Wednesday.')).toBeInTheDocument();
  });

  it('a right pick is not wrong', async () => {
    const ctl = mockCtl();
    render(<RhythmScene t={1} reduced={false} view={view} ctl={ctl} />);
    await userEvent.click(screen.getByRole('button', { name: 'Wednesday' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: false });
    expect(screen.getAllByText('You guessed it. Of course you did.').length).toBeGreaterThan(0);
  });

  it('going back after a pick opens on the answer, with the pick kept', () => {
    const ctl = mockCtl();
    ctl.answered.mockImplementation((key) => (key === 'rhythm' ? 5 : undefined));
    render(<RhythmScene t={1} reduced={false} view={view} ctl={ctl} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByText('You guessed Friday. Close, but…').length).toBeGreaterThan(0);
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: true });
    expect(ctl.setMode).toHaveBeenCalledWith('timeline', 12000);
    expect(ctl.answer).not.toHaveBeenCalled();
  });

  it('a day tied with the favourite is right, and the answer names it', async () => {
    const ctl = mockCtl();
    const tied = { ...view, weekdays: [6, 5, 12, 5, 4, 12, 2] };
    render(<RhythmScene t={1} reduced={false} view={tied} ctl={ctl} />);
    await userEvent.click(screen.getByRole('button', { name: 'Saturday' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: false });
    expect(ctl.answer).toHaveBeenCalledWith(6, { correct: true });
    expect(screen.getAllByText('You guessed it. Of course you did.').length).toBeGreaterThan(0);
    expect(screen.getByText('Saturday.')).toBeInTheDocument();
  });
});

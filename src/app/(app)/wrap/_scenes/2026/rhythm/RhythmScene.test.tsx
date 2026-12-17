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

  it('a day tied with the favourite is right; the answer names the tie and the most recent day', async () => {
    const ctl = mockCtl();
    const tied = { ...view, weekdays: [6, 5, 12, 5, 4, 12, 2] };
    render(<RhythmScene t={1} reduced={false} view={tied} ctl={ctl} />);
    await userEvent.click(screen.getByRole('button', { name: 'Saturday' }));
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true, wrong: false });
    expect(ctl.answer).toHaveBeenCalledWith(6, { correct: true });
    expect(screen.getAllByText('You guessed it. Of course you did.').length).toBeGreaterThan(0);
    // The server's day (the tied day with the latest session) takes the stamp, so it is the day named.
    expect(screen.getByText('Wednesday.')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Wednesday and Saturday tied for your top day, with 12 sessions each. Wednesday came most recently, so it takes your stamp.',
      ),
    ).toBeInTheDocument();
  });

  it('one session: said without the number', async () => {
    const one = { ...view, favouriteDay: 7, favouriteDayPct: 100, weekdays: [0, 0, 0, 0, 0, 0, 1] };
    render(<RhythmScene t={1} reduced={false} view={one} ctl={mockCtl()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sunday' }));
    expect(screen.getAllByText('Your session this year was on a Sunday.')).toHaveLength(2);
    expect(screen.queryByText(/100%/)).not.toBeInTheDocument();
  });

  it('no stamp: the answer stays, with the week drawn under it', async () => {
    render(<RhythmScene t={1} reduced={false} view={{ ...view, stamp: null }} ctl={mockCtl()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Monday' }));
    expect(
      screen.getByRole('img', {
        name: /your sessions by weekday\. monday 6, tuesday 5, wednesday 12/i,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText('That makes you a…')).not.toBeInTheDocument();
  });
});

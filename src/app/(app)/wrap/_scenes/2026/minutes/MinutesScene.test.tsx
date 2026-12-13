import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { goodness, mockCtl, muhammad } from '../sceneTestKit';
import { ANSWER_MS, selectMinutes } from './minutesFrame';
import { MinutesScene } from './MinutesScene';

const view = selectMinutes(goodness());

describe('MinutesScene', () => {
  it('asks with a labelled slider in the edition range and a button', () => {
    render(<MinutesScene t={1} reduced={false} view={view} ctl={mockCtl()} />);
    expect(screen.getByRole('heading', { name: /how many minutes/i })).toBeInTheDocument();
    const slider = screen.getByRole('slider', { name: 'I gave about' });
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '2880');
    expect(slider).toHaveAttribute('step', '30');
    expect(slider).toHaveAttribute('aria-valuetext', '1,200 minutes');
    expect(screen.getByRole('button', { name: "Let's see" })).toBeInTheDocument();
  });

  it('a guess is recorded, marks the scene done and restarts on the answer', async () => {
    const ctl = mockCtl();
    render(<MinutesScene t={1} reduced={false} view={view} ctl={ctl} />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '2100' } });
    await userEvent.click(screen.getByRole('button', { name: "Let's see" }));
    expect(ctl.answer).toHaveBeenCalledWith(2100, { correct: true });
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true });
    expect(ctl.setMode).toHaveBeenCalledWith('timeline', ANSWER_MS);
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(screen.getByText('You guessed 2,100. Almost exactly right.')).toBeInTheDocument();
    expect(screen.getByText('The same time, in lectures')).toBeInTheDocument();
  });

  it('a guess far off asks for the real number, and the unit is from the letter', async () => {
    render(<MinutesScene t={1} reduced view={selectMinutes(muhammad())} ctl={mockCtl()} />);
    await userEvent.click(screen.getByRole('button', { name: "Let's see" }));
    expect(screen.getByText('You guessed 200. The real number:')).toBeInTheDocument();
    expect(screen.getByText('240')).toBeInTheDocument();
    expect(screen.getByText('The same time, in class periods')).toBeInTheDocument();
  });

  it('going back after a guess opens on the answer, with the guess kept', () => {
    const ctl = mockCtl();
    ctl.answered.mockImplementation((key) => (key === 'minutes' ? 2100 : undefined));
    render(<MinutesScene t={1} reduced={false} view={view} ctl={ctl} />);
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(screen.getByText('You guessed 2,100. Almost exactly right.')).toBeInTheDocument();
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true });
    expect(ctl.setMode).toHaveBeenCalledWith('timeline', ANSWER_MS);
    expect(ctl.answer).not.toHaveBeenCalled();
  });

  it('v2 under two hours: no ticket, the same time in seconds in its place', () => {
    const v = { ...view, minutes: 90, guess: false, ticket: null };
    render(<MinutesScene t={1} reduced={false} view={v} ctl={mockCtl()} />);
    expect(screen.getByText('Or 5,400 seconds, if you like a bigger number.')).toBeInTheDocument();
    expect(screen.queryByText('The same time, in flights')).not.toBeInTheDocument();
    expect(screen.queryByText(/The same time, in/)).not.toBeInTheDocument();
  });

  it('v2 with travel: the flights ticket, no seconds line', () => {
    const v = {
      ...view,
      guess: false,
      ticket: { route: 'lagos_london' as const, count: 5, almost: false },
    };
    render(<MinutesScene t={1} reduced view={v} ctl={mockCtl()} />);
    expect(screen.getByText('The same time, in flights')).toBeInTheDocument();
    expect(screen.queryByText(/seconds, if you like/)).not.toBeInTheDocument();
  });
});

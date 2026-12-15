import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { active, goodness, light, mockCtl, muhammad } from '../sceneTestKit';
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

  it('a lighter year: the class periods as numbered cards, with no flights or seconds', () => {
    render(<MinutesScene t={1} reduced view={selectMinutes(light())} ctl={mockCtl()} />);
    expect(screen.getByText('The same time, in class periods')).toBeInTheDocument();
    expect(screen.getByText('150 min')).toBeInTheDocument();
    expect(screen.getByText('50 minutes each')).toBeInTheDocument();
    expect(screen.getAllByText('50 min')).toHaveLength(3);
    expect(
      screen.getByText(
        "Time you could have spent in 3 classes of your own, you gave to someone else's future.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/flights|seconds/)).not.toBeInTheDocument();
  });

  it('a busy year: the lectures as blocks, no numbered cards', () => {
    const v = { ...selectMinutes(active()), guess: false };
    const { container } = render(<MinutesScene t={1} reduced view={v} ctl={mockCtl()} />);
    expect(screen.getByText('The same time, in lectures')).toBeInTheDocument();
    expect(screen.getByText('90 minutes each')).toBeInTheDocument();
    expect(screen.queryByText('90 min')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(24);
  });

  it.each([
    [3, undefined],
    [4, 'few'],
    [8, 'many'],
  ])('a lighter year of %i periods: one row of numbered cards, one column each', (n, across) => {
    const l = light();
    const v = {
      ...selectMinutes({ ...l, figures: { ...l.figures, minutes: n * 50 } }),
      guess: false,
    };
    const { container } = render(<MinutesScene t={1} reduced view={v} ctl={mockCtl()} />);
    // Reduced motion: every card filled at once, each with its minutes.
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(n);
    expect(screen.getAllByText('50 min')).toHaveLength(n);
    const row = container.querySelector('[data-filled]')!.parentElement!;
    expect(row.getAttribute('data-across') ?? undefined).toBe(across);
    expect(row.style.gridTemplateColumns).toBe(across ? `repeat(${n}, minmax(0, 1fr))` : '');
    expect(screen.queryByText(/One week|P1/)).not.toBeInTheDocument();
  });

  it('no whole unit: the minutes alone, no ticket', () => {
    const v = { ...view, minutes: 20, guess: false, ticket: null };
    render(<MinutesScene t={1} reduced={false} view={v} ctl={mockCtl()} />);
    expect(screen.queryByText(/The same time, in/)).not.toBeInTheDocument();
    expect(screen.getByText('You gave 20 minutes of mentoring this year.')).toBeInTheDocument();
  });
});

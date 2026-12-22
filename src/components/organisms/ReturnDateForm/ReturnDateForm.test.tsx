import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReturnDateForm } from './ReturnDateForm';

const setup = (booked: { day: string; mentee: string | null }[] = []) => {
  const onSave = vi.fn();
  render(
    <ReturnDateForm
      today="2026-10-01"
      booked={booked}
      saving={false}
      error={null}
      onCancel={vi.fn()}
      onSave={onSave}
    />,
  );
  return { onSave, user: userEvent.setup() };
};

describe('ReturnDateForm', () => {
  it('a preset sets the return day and says when the reminder comes', async () => {
    const { onSave, user } = setup();
    await user.click(screen.getByRole('radio', { name: '1 week' }));
    expect(screen.getByRole('radio', { name: '1 week' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('We’ll remind you before Thu, Oct 8.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Travel or time off' }));
    await user.click(screen.getByRole('button', { name: 'Set as busy' }));
    expect(onSave).toHaveBeenCalledWith({
      returnOn: '2026-10-08',
      reason: 'travel_or_time_off',
      note: null,
    });
  });

  it('Pick a date waits for a day, from tomorrow on', async () => {
    const { onSave, user } = setup();
    await user.click(screen.getByRole('radio', { name: 'Pick a date' }));
    expect(screen.getByRole('button', { name: 'Set as busy' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Thursday, October 1(,|$)/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await user.click(screen.getByRole('button', { name: /^Saturday, October 10/ }));
    await user.click(screen.getByRole('button', { name: 'Work or study commitments' }));
    await user.click(screen.getByRole('button', { name: 'Set as busy' }));
    expect(onSave).toHaveBeenCalledWith({
      returnOn: '2026-10-10',
      reason: 'work_or_study',
      note: null,
    });
  });

  it('the chips are a radiogroup: arrow keys move and pick', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('radio', { name: '1 week' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '2 weeks' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: '2 weeks' })).toHaveAttribute('aria-checked', 'true');
  });

  it('says a session inside the busy stretch stays booked, naming the mentee', async () => {
    const { user } = setup([
      { day: '2026-10-04', mentee: 'Taofeeq' },
      { day: '2026-11-20', mentee: 'Ada' },
    ]);
    await user.click(screen.getByRole('radio', { name: '1 week' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your session with Taofeeq on Sun, Oct 4 stays booked. Busy only stops new bookings.',
    );
  });

  it('Not sure yet covers every booked session from today on', async () => {
    const { onSave, user } = setup([
      { day: '2026-10-04', mentee: 'Taofeeq' },
      { day: '2026-11-20', mentee: 'Ada' },
    ]);
    await user.click(screen.getByRole('radio', { name: 'Not sure yet' }));
    expect(
      screen.getByText('You’ll stay busy until you switch yourself back.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your sessions on Sun, Oct 4 and Fri, Nov 20 stay booked.',
    );
    await user.click(screen.getByRole('button', { name: 'Taking a break from mentoring' }));
    await user.click(screen.getByRole('button', { name: 'Set as busy' }));
    expect(onSave).toHaveBeenCalledWith({ returnOn: null, reason: 'taking_a_break', note: null });
  });

  describe('why (decision 390: required, read only by EduFurther)', () => {
    it('Set as busy waits for a reason as well as a date, and says who reads it', async () => {
      const { user } = setup();
      expect(screen.getByText('What’s taking you away?')).toBeInTheDocument();
      expect(
        screen.getByText('Only the EduFurther team sees this. Mentees never do.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Set as busy' })).toHaveAccessibleDescription(
        'Pick a return date and a reason',
      );
      await user.click(screen.getByRole('radio', { name: '1 week' }));
      expect(screen.getByRole('button', { name: 'Set as busy' })).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Travel or time off' }));
      expect(screen.getByRole('button', { name: 'Set as busy' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Set as busy' })).not.toHaveAccessibleDescription();
    });

    it('Other asks for a few words, trimmed, at most 280', async () => {
      const { onSave, user } = setup();
      await user.click(screen.getByRole('radio', { name: '2 weeks' }));
      await user.click(screen.getByRole('button', { name: 'Other' }));
      const box = screen.getByRole('textbox', { name: 'Tell us a little more' });
      expect(box).toHaveAttribute('maxlength', '280');
      expect(screen.getByRole('button', { name: 'Set as busy' })).toBeDisabled();
      await user.type(box, '   ');
      expect(screen.getByRole('button', { name: 'Set as busy' })).toBeDisabled();
      await user.type(box, 'New job in January  ');
      await user.click(screen.getByRole('button', { name: 'Set as busy' }));
      expect(onSave).toHaveBeenCalledWith({
        returnOn: '2026-10-15',
        reason: 'other',
        note: 'New job in January',
      });
    });

    it('changing the date: the reason shared shows folded, and Change opens it', async () => {
      const onSave = vi.fn();
      const user = userEvent.setup();
      render(
        <ReturnDateForm
          today="2026-10-01"
          booked={[]}
          saving={false}
          error={null}
          onCancel={vi.fn()}
          onSave={onSave}
          shared={{ reason: 'travel_or_time_off', note: null }}
        />,
      );
      expect(screen.getByText('Reason shared:')).toBeInTheDocument();
      expect(screen.getByText('Travel or time off')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Work or study commitments' })).toBeNull();
      await user.click(screen.getByRole('radio', { name: '1 month' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenLastCalledWith({
        returnOn: '2026-10-31',
        reason: 'travel_or_time_off',
        note: null,
      });
      await user.click(screen.getByRole('button', { name: 'Change' }));
      await user.click(screen.getByRole('button', { name: 'Work or study commitments' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenLastCalledWith({
        returnOn: '2026-10-31',
        reason: 'work_or_study',
        note: null,
      });
    });

    it.each([
      ['an unknown code', { reason: 'something_new' as never, note: null }],
      ['Other with no words', { reason: 'other' as const, note: null }],
    ])('changing the date with %s: the reason is open, not folded', (_, shared) => {
      render(
        <ReturnDateForm
          today="2026-10-01"
          booked={[]}
          saving={false}
          error={null}
          onCancel={vi.fn()}
          onSave={vi.fn()}
          shared={shared}
        />,
      );
      expect(screen.queryByText('Reason shared:')).toBeNull();
      expect(screen.getByRole('button', { name: 'Other' })).toBeInTheDocument();
    });

    it('changing the date of a pause from before reasons were asked: asks now', () => {
      render(
        <ReturnDateForm
          today="2026-10-01"
          booked={[]}
          saving={false}
          error={null}
          onCancel={vi.fn()}
          onSave={vi.fn()}
          shared={{ reason: null, note: null }}
        />,
      );
      expect(screen.queryByText('Reason shared:')).toBeNull();
      expect(screen.getByRole('button', { name: 'Other' })).toBeInTheDocument();
    });
  });

  it('a new choice tells the page (it clears a failed save’s message)', async () => {
    const onEdit = vi.fn();
    render(
      <ReturnDateForm
        today="2026-10-01"
        booked={[]}
        saving={false}
        error="Pick a return date after today."
        onCancel={vi.fn()}
        onEdit={onEdit}
        onSave={vi.fn()}
      />,
    );
    await userEvent.setup().click(screen.getByRole('radio', { name: '2 weeks' }));
    expect(onEdit).toHaveBeenCalled();
  });

  it('a failed save shows the line, said once: by the page’s live region, not an alert here', () => {
    render(
      <ReturnDateForm
        today="2026-10-01"
        booked={[]}
        saving={false}
        error="Pick a return date after today."
        onCancel={vi.fn()}
        onSave={vi.fn()}
      />,
    );
    expect(screen.getByText('Pick a return date after today.')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

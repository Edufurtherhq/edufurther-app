import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VoteButton } from './VoteButton';

describe('VoteButton', () => {
  it('a toggle named for what pressing it does, with the count', async () => {
    const onToggle = vi.fn();
    render(<VoteButton votes={17} voted={false} title="Dark mode" onToggle={onToggle} />);
    const b = screen.getByRole('button', { name: 'Vote for Dark mode. 17 votes' });
    expect(b).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(b);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('voted: pressed, and says it takes the vote back; one vote is singular', () => {
    render(<VoteButton votes={1} voted title="Dark mode" onToggle={() => {}} />);
    const b = screen.getByRole('button', { name: 'Remove your vote for Dark mode. 1 vote' });
    expect(b).toHaveAttribute('aria-pressed', 'true');
  });

  it('disabled does nothing', async () => {
    const onToggle = vi.fn();
    render(<VoteButton votes={2} voted={false} title="X" onToggle={onToggle} disabled />);
    await userEvent.click(screen.getByRole('button'));
    expect(onToggle).not.toHaveBeenCalled();
  });
});

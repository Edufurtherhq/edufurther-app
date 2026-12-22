import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RemovableChip } from './RemovableChip';

describe('RemovableChip', () => {
  it('shows the label and a × named for it that removes', async () => {
    const onRemove = vi.fn();
    render(
      <RemovableChip removeLabel="Remove Lagos Business School" onRemove={onRemove}>
        Lagos Business School
      </RemovableChip>,
    );
    expect(screen.getByText('Lagos Business School')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Lagos Business School' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('busy: the × waits but keeps focus (aria-disabled, not disabled)', async () => {
    const onRemove = vi.fn();
    render(
      <RemovableChip removeLabel="Unblock Mon 3 Nov" onRemove={onRemove} busy>
        Mon 3 Nov
      </RemovableChip>,
    );
    const x = screen.getByRole('button', { name: 'Unblock Mon 3 Nov' });
    expect(x).toHaveAttribute('aria-disabled', 'true');
    expect(x).not.toBeDisabled();
    await userEvent.click(x);
    expect(onRemove).not.toHaveBeenCalled();
  });

  it('as="li" renders a list item, and the ref is the × (for moving focus on)', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <ul>
        <RemovableChip as="li" ref={ref} removeLabel="Remove French" onRemove={() => {}}>
          French
        </RemovableChip>
      </ul>,
    );
    expect(screen.getByRole('listitem')).toHaveTextContent('French');
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Remove French' }));
    expect(ref.current).toHaveAttribute('data-remove');
  });
});

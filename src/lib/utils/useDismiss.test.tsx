import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useDismiss, type DismissReason } from './useDismiss';

function Popup({ onDismiss }: { onDismiss: (why: DismissReason) => void }) {
  const [open, setOpen] = useState(true);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const onEscape = useDismiss(open, [panel, trigger], (why) => {
    onDismiss(why);
    setOpen(false);
  });
  return (
    <div onKeyDown={() => onDismiss('outside')}>
      <button ref={trigger} type="button" onClick={() => setOpen((o) => !o)}>
        Trigger
      </button>
      {open && (
        <div ref={panel} onKeyDown={onEscape}>
          <button type="button">Inside</button>
        </div>
      )}
      <button type="button">Elsewhere</button>
    </div>
  );
}

describe('useDismiss', () => {
  it('closes on a press outside, in the capture phase, and says so', () => {
    const onDismiss = vi.fn();
    render(<Popup onDismiss={onDismiss} />);
    // A handler that stops the press can't keep it open: capture runs first.
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    elsewhere.addEventListener('pointerdown', (e) => e.stopPropagation());
    fireEvent.pointerDown(elsewhere);
    expect(onDismiss).toHaveBeenCalledWith('outside');
    expect(screen.queryByRole('button', { name: 'Inside' })).toBeNull();
  });

  it('a press inside the panel or on the trigger is not outside', () => {
    const onDismiss = vi.fn();
    render(<Popup onDismiss={onDismiss} />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Inside' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Trigger' }));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('Escape closes it, and only it: the key goes no further', async () => {
    const onDismiss = vi.fn();
    const onDocument = vi.fn();
    document.addEventListener('keydown', onDocument);
    render(<Popup onDismiss={onDismiss} />);
    screen.getByRole('button', { name: 'Inside' }).focus();
    await userEvent.keyboard('{Escape}');
    // Once, with the reason: the wrapper's own handler and a dialog's never hear it.
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith('escape');
    expect(onDocument).not.toHaveBeenCalled();
    document.removeEventListener('keydown', onDocument);
  });

  it('stops listening once closed', async () => {
    const onDismiss = vi.fn();
    render(<Popup onDismiss={onDismiss} />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

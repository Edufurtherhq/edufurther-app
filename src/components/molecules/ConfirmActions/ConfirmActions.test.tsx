import { render, screen } from '@testing-library/react';
import { ConfirmActions, confirmClose } from './ConfirmActions';

describe('confirmClose', () => {
  const keep = () => {};
  const dismiss = () => {};
  it('keeps when nothing is running', () => {
    expect(confirmClose(false, keep, dismiss)).toEqual({ onClose: keep, closeDisabled: false });
  });
  it('is off while the request runs', () => {
    const r = confirmClose(true, keep);
    expect(r.closeDisabled).toBe(true);
    expect(r.onClose).not.toBe(keep);
  });
  it('dismisses while the request runs, where the caller allows it', () => {
    expect(confirmClose(true, keep, dismiss)).toEqual({ onClose: dismiss, closeDisabled: false });
  });
});

describe('ConfirmActions error', () => {
  const props = {
    keepLabel: 'Keep it',
    confirmLabel: 'Delete',
    onKeep: vi.fn(),
    onConfirm: vi.fn(),
  };
  it('the alert region is there, empty, before any failure, and the failure fills it', () => {
    const { rerender } = render(<ConfirmActions {...props} />);
    const region = screen.getByRole('alert');
    expect(region).toBeEmptyDOMElement();
    rerender(<ConfirmActions {...props} error="We couldn’t delete it." />);
    expect(screen.getByRole('alert')).toBe(region);
    expect(region).toHaveTextContent('We couldn’t delete it.');
  });

  it('confirmDisabled turns confirm off, but not while it runs (busy stays focusable)', () => {
    const { rerender } = render(<ConfirmActions {...props} confirmDisabled />);
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
    rerender(<ConfirmActions {...props} confirmDisabled pending />);
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
  });
});

describe('ConfirmActions layout', () => {
  const props = {
    keepLabel: 'Keep Google Meet',
    confirmLabel: 'Switch to EduFurther video',
    onKeep: vi.fn(),
    onConfirm: vi.fn(),
  };

  /** Safe choice first, which is also the drawn order (Modal.dc.html). */
  it('puts keep before confirm by default', () => {
    render(<ConfirmActions {...props} />);
    const [first, second] = screen.getAllByRole('button');
    expect(first).toHaveAccessibleName('Keep Google Meet');
    expect(second).toHaveAccessibleName('Switch to EduFurther video');
  });

  /**
   * Stacked, the action is on top. Reading order and focus order must agree,
   * so the DOM order flips with the drawn order rather than only the CSS
   * (WCAG 1.3.2, 2.4.3). The dialog still opens focused on Keep.
   */
  it('puts the action on top when stacked, and keeps initial focus on Keep', () => {
    render(<ConfirmActions {...props} layout="stack" />);
    const [first, second] = screen.getAllByRole('button');
    expect(first).toHaveAccessibleName('Switch to EduFurther video');
    expect(second).toHaveAccessibleName('Keep Google Meet');
    expect(second).toHaveAttribute('data-autofocus');
  });

  /** An edit modal's footer: Keep first, then the action; the form's field takes first focus. */
  it('end: keep then confirm, and no autofocus on Keep', () => {
    render(<ConfirmActions {...props} layout="end" />);
    const [first, second] = screen.getAllByRole('button');
    expect(first).toHaveAccessibleName('Keep Google Meet');
    expect(second).toHaveAccessibleName('Switch to EduFurther video');
    expect(first).not.toHaveAttribute('data-autofocus');
  });
});

describe('ConfirmActions: the action as a link', () => {
  it('draws the FollowLink, and tells its onFollow, then onConfirm, on a click or a middle-click', () => {
    const calls: string[] = [];
    render(
      <ConfirmActions
        keepLabel="Not now"
        confirmLabel="Move to Google Meet"
        tone="default"
        confirmLink={{ href: '/sessions/b1/meet', onFollow: () => calls.push('follow') }}
        onKeep={vi.fn()}
        onConfirm={() => calls.push('confirm')}
      />,
    );
    const link = screen.getByRole('link', { name: 'Move to Google Meet (opens in a new tab)' });
    expect(link).toHaveAttribute('href', '/sessions/b1/meet');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByRole('button', { name: /Move/ })).not.toBeInTheDocument();
    link.addEventListener('click', (e) => e.preventDefault());
    link.click();
    link.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(calls).toEqual(['follow', 'confirm', 'follow', 'confirm']);
  });

  it('in this window (the installed iPhone app): no new tab', () => {
    render(
      <ConfirmActions
        keepLabel="Not now"
        confirmLabel="Move to Google Meet"
        tone="default"
        confirmLink={{ href: '/sessions/b1/meet?open=safari', sameWindow: true }}
        onKeep={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole('link', { name: 'Move to Google Meet' })).not.toHaveAttribute('target');
  });
});

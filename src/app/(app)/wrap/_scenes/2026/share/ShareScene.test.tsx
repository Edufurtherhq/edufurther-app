import { fireEvent, render, screen } from '@testing-library/react';
import { mockCtl } from '../sceneTestKit';
import { REVEAL_MS, ShareScene } from './ShareScene';

const view = { sharePct: 33.6, year: 2026 };

describe('ShareScene', () => {
  it('keeps the number under the card until revealed, then the button does what scratching does', () => {
    const ctl = mockCtl();
    const { rerender } = render(<ShareScene t={0} reduced={false} view={view} ctl={ctl} />);
    expect(screen.queryByRole('img', { name: /33\.6% of all mentoring time/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'tap to reveal' }));
    expect(ctl.cue).toHaveBeenCalledWith('revealTear');
    expect(ctl.cueState).toHaveBeenCalledWith({ done: true });
    expect(ctl.setMode).toHaveBeenCalledWith('dwell', REVEAL_MS);

    rerender(<ShareScene t={1} reduced={false} view={view} ctl={ctl} />);
    expect(screen.getByRole('img', { name: /33\.6% of all mentoring time/ })).toBeInTheDocument();
    expect(screen.getByText('1 in every 3 minutes')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'tap to reveal' })).toBeNull();
    // Focus moves to the answer, which reads the final figure, not the count-up.
    const answer = screen.getByText('33.6%').parentElement!.parentElement!;
    expect(answer).toHaveFocus();
  });

  it('with no share, asks nothing and lets the letter move on', () => {
    const ctl = mockCtl();
    const { container } = render(
      <ShareScene t={0} reduced view={{ sharePct: null, year: 2026 }} ctl={ctl} />,
    );
    expect(container).toBeEmptyDOMElement();
    expect(ctl.setMode).toHaveBeenCalledWith('dwell');
  });

  it('keeps the reveal without sending it, and going back opens on the share', () => {
    const ctl = mockCtl();
    render(<ShareScene t={0} reduced={false} view={view} ctl={ctl} />);
    fireEvent.click(screen.getByRole('button', { name: 'tap to reveal' }));
    expect(ctl.answer).toHaveBeenCalledWith(1, { send: false });

    const back = mockCtl();
    back.answered.mockImplementation((key) => (key === 'share' ? 1 : undefined));
    render(<ShareScene t={1} reduced={false} view={view} ctl={back} />);
    expect(screen.getAllByRole('img', { name: /33\.6% of all mentoring time/ }).length).toBeGreaterThan(0);
    expect(back.cueState).toHaveBeenCalledWith({ done: true });
    expect(back.setMode).toHaveBeenCalledWith('dwell', REVEAL_MS);
  });
});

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

  it('never reveals while the finger is still scratching; lifting it past the threshold does', () => {
    // jsdom draws nothing: a stand-in context whose cleared share the test sets.
    let cleared = 0;
    const pixels = (f: number) => {
      const alpha = new Uint8ClampedArray(100 * 64).fill(255);
      for (let i = 0; i < Math.round(f * 100); i++) alpha[i * 64 + 3] = 0;
      return alpha;
    };
    const ctx = new Proxy(
      { getImageData: () => ({ data: pixels(cleared) }) },
      { get: (o, k) => (k in o ? o[k as keyof typeof o] : () => ({ addColorStop() {} })) },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 536,
      height: 280,
    } as DOMRect);
    const ctl = mockCtl();
    const { container } = render(<ShareScene t={0} reduced={false} view={view} ctl={ctl} />);
    const canvas = container.querySelector('canvas')!;

    cleared = 0.8; // well past the threshold, finger still down
    fireEvent.pointerDown(canvas, { clientX: 10, clientY: 10, pointerId: 1 });
    for (let i = 0; i < 24; i++) fireEvent.pointerMove(canvas, { clientX: 10 + i, clientY: 10 });
    expect(ctl.setMode).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'tap to reveal' })).toBeInTheDocument();

    fireEvent.pointerUp(canvas, { pointerId: 1 });
    expect(ctl.setMode).toHaveBeenCalledWith('dwell', REVEAL_MS);
    vi.restoreAllMocks();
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
    expect(
      screen.getAllByRole('img', { name: /33\.6% of all mentoring time/ }).length,
    ).toBeGreaterThan(0);
    expect(back.cueState).toHaveBeenCalledWith({ done: true });
    expect(back.setMode).toHaveBeenCalledWith('dwell', REVEAL_MS);
  });
});

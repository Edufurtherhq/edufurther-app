import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { previewStore, resetPreviewStoreForTests } from '@/lib/api/data/previewStore';
import { SILENT, type SceneEntry } from '../_engine/types';
import { LetterShell } from './LetterShell';

type L = object;
/** A scene with its own button that turns the page (and unmounts with it). */
const scene = (key: string): SceneEntry<L> => ({
  key,
  durationMs: 1000,
  initialMode: 'wait',
  ground: () => 'blue',
  render: ({ ctl }) => (
    <button type="button" onClick={ctl.next}>
      {`go from ${key}`}
    </button>
  ),
});

function open(
  width = 1280,
  height = 768,
  extra: Partial<ComponentProps<typeof LetterShell<L>>> = {},
) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
  return render(
    <LetterShell
      letter={{}}
      year={2026}
      scenes={[scene('envelope'), scene('member_since')]}
      slideSeconds={6}
      autoAdvance
      reduced
      barFrom="minutes"
      sealed={false}
      sound={SILENT}
      onClose={() => {}}
      {...extra}
    />,
  );
}

describe('LetterShell', () => {
  it('a scene button that turns the page: focus comes back to the letter, the page is announced, the arrow keys still work', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'go from envelope' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(
      screen.getByText('Page 2 of 2', { selector: '[role="status"] span' }),
    ).toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    });
    expect(screen.getByRole('button', { name: 'go from envelope' })).toBeInTheDocument();
  });

  it('on a phone the page arrows are still there for keyboard and screen readers', () => {
    open(390);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('button', { name: 'go from member_since' })).toBeInTheDocument();
  });

  it('an unopened envelope (a gate): its button is the only way in; once past it, the arrows are back', () => {
    const gate = { ...scene('envelope'), gate: true };
    open(1280, 768, { scenes: [gate, scene('member_since')] });
    // The arrows are out of sight and out of reach; taps and arrow keys don't turn the page.
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Previous page' })).toBeNull();
    act(() => {
      fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    });
    expect(screen.getByRole('button', { name: 'go from envelope' })).toBeInTheDocument();
    // Opened: on to page 2, and back to the envelope the arrows stay.
    fireEvent.click(screen.getByRole('button', { name: 'go from envelope' }));
    expect(screen.getByRole('button', { name: 'go from member_since' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(screen.getByRole('button', { name: 'go from envelope' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
    act(() => {
      fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    });
    expect(screen.getByRole('button', { name: 'go from member_since' })).toBeInTheDocument();
  });

  it('the sound toggle keeps one name; its state is pressed or not', () => {
    open();
    expect(screen.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('turning sound on while the envelope is closed replays its arrival a beat later', () => {
    vi.useFakeTimers();
    try {
      const play = vi.fn();
      const toggle = vi.fn();
      open(1280, 768, { sound: { ...SILENT, play, toggle } });
      // Opening already played the envelope's own timeline.
      play.mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'Sound' }));
      expect(toggle).toHaveBeenCalledTimes(1);
      expect(play).not.toHaveBeenCalledWith('envelopeArrive', undefined);
      act(() => {
        vi.advanceTimersByTime(80);
      });
      expect(play).toHaveBeenCalledWith('envelopeArrive', undefined);
    } finally {
      vi.useRealTimers();
    }
  });

  it('turning sound off, or on past the envelope, replays nothing', () => {
    vi.useFakeTimers();
    try {
      const play = vi.fn();
      open(1280, 768, { sound: { ...SILENT, on: true, play } });
      play.mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'Sound' }));
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(play).not.toHaveBeenCalled();
      cleanup();
      open(1280, 768, { sound: { ...SILENT, play } });
      fireEvent.click(screen.getByRole('button', { name: 'go from envelope' }));
      play.mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'Sound' }));
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(play).not.toHaveBeenCalledWith('envelopeArrive', undefined);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a scene control that removes itself keeps focus in the letter, not on <body>', async () => {
    const Vanishing = () => {
      const [gone, setGone] = useState(false);
      return gone ? (
        <p>opened</p>
      ) : (
        <button type="button" onClick={() => setGone(true)}>
          Open it
        </button>
      );
    };
    render(
      <LetterShell
        letter={{}}
        year={2026}
        scenes={[{ ...scene('envelope'), render: () => <Vanishing /> }]}
        slideSeconds={6}
        autoAdvance
        reduced
        barFrom="minutes"
        sealed={false}
        sound={SILENT}
        onClose={() => {}}
      />,
    );
    const btn = screen.getByRole('button', { name: 'Open it' });
    btn.focus();
    fireEvent.click(btn);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('dialog')));
  });

  it("sends a scene's quiz answer with that scene's key", () => {
    const onAnswer = vi.fn();
    render(
      <LetterShell
        letter={{}}
        year={2026}
        scenes={[
          {
            ...scene('rhythm'),
            render: ({ ctl }) => (
              <button type="button" onClick={() => ctl.answer(3, { correct: true })}>
                Wednesday
              </button>
            ),
          },
        ]}
        slideSeconds={6}
        autoAdvance
        reduced
        barFrom="minutes"
        sealed={false}
        sound={SILENT}
        onClose={() => {}}
        onAnswer={onAnswer}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Wednesday' }));
    expect(onAnswer).toHaveBeenCalledWith('rhythm', 3, true);
  });

  it('keeps an answer for the playback; one kept only is not sent', () => {
    const onAnswer = vi.fn();
    let read: (() => unknown) | undefined;
    render(
      <LetterShell
        letter={{}}
        year={2026}
        scenes={[
          {
            ...scene('share'),
            render: ({ ctl }) => {
              read = () => ctl.answered('share');
              return (
                <button type="button" onClick={() => ctl.answer(1, { send: false })}>
                  Reveal
                </button>
              );
            },
          },
        ]}
        slideSeconds={6}
        autoAdvance
        reduced
        barFrom="minutes"
        sealed={false}
        sound={SILENT}
        onClose={() => {}}
        onAnswer={onAnswer}
      />,
    );
    expect(read?.()).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reveal' }));
    expect(read?.()).toBe(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  describe('the layout choice (Card by default, Wide on a large screen if chosen)', () => {
    const frame = () => document.querySelector('[data-chrome="letter"]');
    const KEY = 'ef-wrap-layout';
    beforeEach(() => localStorage.clear());
    afterEach(() => resetPreviewStoreForTests());

    it('the card by default, on a large screen too', () => {
      open(1440, 900);
      expect(frame()).not.toHaveAttribute('data-layout');
      expect(screen.getByRole('button', { name: 'Card' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('choosing Wide lays it out wide, saves it and reports it once', () => {
      const onLayoutChange = vi.fn();
      open(1440, 900, { onLayoutChange });
      fireEvent.click(screen.getByRole('button', { name: 'Wide' }));
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      expect(localStorage.getItem(KEY)).toBe('wide');
      expect(onLayoutChange).toHaveBeenCalledExactlyOnceWith('wide');
      // Pressing the layout already in force reports nothing.
      fireEvent.click(screen.getByRole('button', { name: 'Wide' }));
      expect(onLayoutChange).toHaveBeenCalledTimes(1);
      // Wide keeps the page arrows, the keys and the controls.
      expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
      expect(screen.getByRole('button', { name: 'go from member_since' })).toBeInTheDocument();
    });

    it('a saved Wide opens wide on a large screen', () => {
      localStorage.setItem(KEY, 'wide');
      open(1194, 834);
      expect(frame()).toHaveAttribute('data-layout', 'wide');
    });

    it('a saved Wide on a small window is the card, without the toggle, and is kept', () => {
      localStorage.setItem(KEY, 'wide');
      open(390, 844);
      expect(frame()).not.toHaveAttribute('data-layout');
      expect(screen.queryByRole('group', { name: 'Layout' })).not.toBeInTheDocument();
      cleanup();
      open(1024, 1366);
      expect(frame()).not.toHaveAttribute('data-layout');
      expect(localStorage.getItem(KEY)).toBe('wide');
    });

    it('a stored value it does not know reads as the card', () => {
      localStorage.setItem(KEY, 'huge');
      open(1440, 900);
      expect(frame()).not.toHaveAttribute('data-layout');
    });

    it('the toggle: a group named by its visible label, two toggle buttons, keyboard operable', async () => {
      const user = userEvent.setup();
      open(1440, 900);
      // The switch moves with the layout (top-left on the card, Wide's bottom
      // bar): look it up again after each choice; focus moves with it.
      const option = (name: 'Card' | 'Wide') =>
        within(screen.getByRole('group', { name: 'Layout' })).getByRole('button', { name });
      expect(
        within(screen.getByRole('group', { name: 'Layout' })).getByText('Layout'),
      ).toBeVisible();
      expect(option('Card')).toHaveAttribute('aria-pressed', 'true');
      expect(option('Wide')).toHaveAttribute('aria-pressed', 'false');
      option('Wide').focus();
      await user.keyboard('{Enter}');
      expect(option('Wide')).toHaveAttribute('aria-pressed', 'true');
      expect(option('Card')).toHaveAttribute('aria-pressed', 'false');
      expect(option('Wide')).toHaveFocus();
      // Tab order is checked in the browser: jsdom has no layout, so the
      // dialog's focus trap sees only the focused button.
      option('Card').focus();
      await user.keyboard(' ');
      expect(option('Card')).toHaveAttribute('aria-pressed', 'true');
      expect(option('Card')).toHaveFocus();
      expect(frame()).not.toHaveAttribute('data-layout');
    });

    it('in Preview as user: switches for the visit, saves nothing and reports nothing', () => {
      previewStore.started(
        's-1',
        {
          id: 'u-1',
          email: 'm@example.test',
          name: 'M',
          firstName: 'M',
          initials: 'M',
          role: 'mentor',
        },
        { revealed: false, canReveal: false },
        '/admin/mentors',
      );
      const onLayoutChange = vi.fn();
      open(1440, 900, { onLayoutChange });
      fireEvent.click(screen.getByRole('button', { name: 'Wide' }));
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      expect(localStorage.getItem(KEY)).toBeNull();
      expect(onLayoutChange).not.toHaveBeenCalled();
    });
  });
});

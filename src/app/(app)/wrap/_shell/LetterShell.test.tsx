import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { SILENT, type SceneEntry } from '../_engine/types';
import { LetterShell } from './LetterShell';

const h = vi.hoisted(() => ({ search: '', replaceQuery: vi.fn() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(h.search),
  usePathname: () => '/dashboard',
}));
vi.mock('@/lib/utils/replaceQuery', () => ({ replaceQuery: h.replaceQuery }));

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

function open(width = 1280, height = 768) {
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

  it('the sound toggle keeps one name; its state is pressed or not', () => {
    open();
    expect(screen.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'false');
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
              <button type="button" onClick={() => ctl.answer(3)}>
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
    expect(onAnswer).toHaveBeenCalledWith('rhythm', 3);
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

  // TEMPORARY with the layout switch (wrapLayout.ts).
  describe('the layout switch', () => {
    const frame = () => document.querySelector('[data-chrome="letter"]');
    afterEach(() => {
      h.search = '';
      h.replaceQuery.mockClear();
      vi.unstubAllEnvs();
    });

    it('auto: the card on a phone', () => {
      open(390, 844);
      expect(frame()).not.toHaveAttribute('data-layout');
    });

    it('auto: wide on a landscape window from 1024', () => {
      open(1440, 900);
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      // Wide keeps the page arrows, the keys and the controls.
      expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
      expect(screen.getByRole('button', { name: 'go from member_since' })).toBeInTheDocument();
    });

    it('?wrapLayout= overrides it outside production', () => {
      h.search = 'wrap=2026&wrapLayout=card';
      open(1440, 900);
      expect(frame()).not.toHaveAttribute('data-layout');
    });

    it('the toggle shows the layout in force and sets the param, keeping the rest of the query', () => {
      h.search = 'wrap=2026&wrapLayout=wide';
      window.history.replaceState(null, '', '/dashboard?wrap=2026&wrapLayout=wide');
      open(1194, 834);
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      const group = screen.getByRole('group', { name: 'Layout' });
      expect(group).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Wide' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: 'Card' })).toHaveAttribute('aria-pressed', 'false');
      fireEvent.click(screen.getByRole('button', { name: 'Card' }));
      expect(h.replaceQuery).toHaveBeenCalledWith('/dashboard?wrap=2026&wrapLayout=card');
    });

    it('no toggle on a phone or a portrait tablet, where Card and Wide look alike', () => {
      open(390, 844);
      expect(screen.queryByRole('group', { name: 'Layout' })).not.toBeInTheDocument();
      cleanup();
      open(1024, 1366);
      expect(screen.queryByRole('group', { name: 'Layout' })).not.toBeInTheDocument();
    });

    it('a forced layout on a phone still applies, without the toggle', () => {
      h.search = 'wrap=2026&wrapLayout=wide';
      open(390, 844);
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      expect(screen.queryByRole('group', { name: 'Layout' })).not.toBeInTheDocument();
    });

    it('production: no toggle, and the param is ignored', () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production');
      h.search = 'wrap=2026&wrapLayout=card';
      open(1440, 900);
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      expect(screen.queryByRole('group', { name: 'Layout' })).not.toBeInTheDocument();
    });

    it('staging: the toggle shows', () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'staging');
      open(1440, 900);
      expect(screen.getByRole('group', { name: 'Layout' })).toBeInTheDocument();
    });
  });
});

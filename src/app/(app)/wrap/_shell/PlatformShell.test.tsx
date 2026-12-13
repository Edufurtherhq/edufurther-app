import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { SILENT, type SceneEntry } from '../_engine/types';
import { PlatformShell } from './PlatformShell';

type W = object;
const scene = (key: string): SceneEntry<W> => ({
  key,
  durationMs: 1000,
  initialMode: 'wait',
  ground: () => 'blue',
  render: () => <p>{`scene ${key}`}</p>,
});

function open(
  width = 1280,
  height = 768,
  extra: Partial<ComponentProps<typeof PlatformShell<W>>> = {},
) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
  return render(
    <PlatformShell
      wrap={{}}
      year={2026}
      scenes={[scene('title'), { ...scene('mentees'), wide: true }]}
      slideSeconds={6}
      autoAdvance
      reduced
      sound={SILENT}
      {...extra}
    />,
  );
}

const frame = () => document.querySelector('[data-chrome="platform"]');

describe('PlatformShell', () => {
  it('is the page’s main content, not a dialog, with the design’s chrome', () => {
    open();
    expect(screen.getByRole('main', { name: 'EduFurther’s 2026, in pages' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('2026 Wrapped')).toBeInTheDocument();
    // No sound and no Close (it is a page: Back leaves it).
    expect(screen.queryByRole('button', { name: 'Sound' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('Replay goes back to the first page; the arrows still turn pages', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('scene mentees')).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Replay from the start' }));
    });
    expect(screen.getByText('scene title')).toBeInTheDocument();
  });

  describe('the layout choice (the letter’s: Card by default, Wide on a large screen if chosen)', () => {
    const KEY = 'ef-wrap-layout';
    beforeEach(() => localStorage.clear());
    const option = (name: 'Card' | 'Wide') =>
      within(screen.getByRole('group', { name: 'Layout' })).getByRole('button', { name });

    it('is the card by default, with the switch on a large landscape window', () => {
      open(1440, 900);
      expect(frame()).not.toHaveAttribute('data-layout');
      expect(option('Card')).toHaveAttribute('aria-pressed', 'true');
    });

    it('a phone keeps the card, with no switch, even with Wide saved', () => {
      localStorage.setItem(KEY, 'wide');
      open(390, 844);
      expect(frame()).not.toHaveAttribute('data-layout');
      expect(screen.queryByRole('group', { name: 'Layout' })).toBeNull();
      expect(localStorage.getItem(KEY)).toBe('wide');
    });

    it('shares the letter’s saved choice: a Wide chosen in the letter opens the Platform wrap wide', () => {
      localStorage.setItem(KEY, 'wide');
      open(1440, 900);
      expect(frame()).toHaveAttribute('data-layout', 'wide');
    });

    it('choosing Wide lays it out wide, saves it on this device and reports it once', () => {
      const onLayoutChange = vi.fn();
      open(1440, 900, { onLayoutChange });
      fireEvent.click(option('Wide'));
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      expect(localStorage.getItem(KEY)).toBe('wide');
      expect(onLayoutChange).toHaveBeenCalledExactlyOnceWith('wide');
      fireEvent.click(option('Wide'));
      expect(onLayoutChange).toHaveBeenCalledTimes(1);
      // Wide keeps the page controls: Replay, Pause and the arrows.
      expect(screen.getByRole('button', { name: 'Replay from the start' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
    });

    it('works without a reader to report to (a signed-out visitor’s page)', () => {
      open(1440, 900);
      fireEvent.click(option('Wide'));
      expect(frame()).toHaveAttribute('data-layout', 'wide');
      expect(localStorage.getItem(KEY)).toBe('wide');
    });

    it('the switch is keyboard operable and focus follows the pressed button as it moves', async () => {
      const user = userEvent.setup();
      open(1440, 900);
      option('Wide').focus();
      await user.keyboard('{Enter}');
      expect(option('Wide')).toHaveAttribute('aria-pressed', 'true');
      expect(option('Wide')).toHaveFocus();
      option('Card').focus();
      await user.keyboard(' ');
      expect(option('Card')).toHaveAttribute('aria-pressed', 'true');
      expect(option('Card')).toHaveFocus();
      expect(frame()).not.toHaveAttribute('data-layout');
    });

    it('Wide draws the page’s own bottom content in the bar, beside the switch', () => {
      localStorage.setItem(KEY, 'wide');
      open(1440, 900, {
        bottom: ({ layout }) => <a href="/explore">{`cta ${layout}`}</a>,
      });
      expect(screen.getByRole('link', { name: 'cta wide' })).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'Layout' })).toBeInTheDocument();
    });
  });
});

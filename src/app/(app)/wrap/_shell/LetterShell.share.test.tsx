import { act, fireEvent, render, screen } from '@testing-library/react';
import { SILENT, type SceneEntry, type SoundPort } from '../_engine/types';
import { LetterShell, type LetterShellProps } from './LetterShell';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  usePathname: () => '/dashboard',
}));

type L = object;
const scene = (key: string): SceneEntry<L> => ({
  key,
  durationMs: 1000,
  initialMode: 'hold',
  ground: () => 'blue',
  render: () => <p>{`scene ${key}`}</p>,
});

/** The carousel stand-in: its own heading takes focus, as CarouselView's does. */
const carousel = (back: () => void) => (
  <section aria-label="carousel">
    <h2 tabIndex={-1} ref={(el) => el?.focus()}>
      The carousel
    </h2>
    <button type="button" onClick={back}>
      Back to your letter
    </button>
  </section>
);

function open(props: Partial<LetterShellProps<L>> = {}) {
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
  const onClose = vi.fn();
  render(
    <LetterShell
      letter={{}}
      year={2026}
      scenes={[scene('minutes'), scene('share')]}
      slideSeconds={6}
      autoAdvance
      reduced
      barFrom="minutes"
      sealed={false}
      sound={SILENT}
      onClose={onClose}
      {...props}
    />,
  );
  return onClose;
}

const share = () => screen.getByRole('button', { name: 'Share your letter' });

describe('LetterShell: Share swaps in the carousel', () => {
  it('no carousel (no page to draw): no Share button', () => {
    open();
    expect(screen.queryByRole('button', { name: 'Share your letter' })).toBeNull();
  });

  it('opens in place of the letter, focus on its heading; the letter waits, hidden', () => {
    open({ carousel });
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    fireEvent.click(share());
    expect(screen.getByRole('heading', { name: 'The carousel' })).toHaveFocus();
    // Still mounted, so it comes back where it was: hidden, not gone.
    expect(screen.getByText('scene share')).not.toBeVisible();
  });

  it('Back returns to the same page, with focus on Share', () => {
    open({ carousel });
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    fireEvent.click(share());
    fireEvent.click(screen.getByRole('button', { name: 'Back to your letter' }));
    expect(screen.getByText('scene share')).toBeVisible();
    expect(share()).toHaveFocus();
  });

  it('Escape returns to the letter, not out of it; the next Escape closes', () => {
    const onClose = open({ carousel });
    fireEvent.click(share());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'The carousel' })).toBeNull();
    expect(share()).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('the letter pauses and its music stops; back, it plays on (a reader’s own pause stays)', () => {
    const music = vi.fn();
    const sound: SoundPort = { ...SILENT, music };
    open({ carousel, sound });
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    fireEvent.click(share());
    expect(music).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('button', { name: 'Play', hidden: true })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to your letter' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

    // Paused by the reader before Share: still paused after.
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    fireEvent.click(share());
    fireEvent.click(screen.getByRole('button', { name: 'Back to your letter' }));
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('the arrow keys are the carousel’s while it is open', () => {
    open({ carousel });
    fireEvent.click(share());
    act(() => {
      fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Back to your letter' }));
    expect(screen.getByText('scene minutes')).toBeVisible();
  });
});

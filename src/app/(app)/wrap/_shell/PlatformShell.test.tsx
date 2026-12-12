import { act, fireEvent, render, screen } from '@testing-library/react';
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

function open() {
  return render(
    <PlatformShell
      wrap={{}}
      year={2026}
      scenes={[scene('title'), scene('mentees')]}
      slideSeconds={6}
      autoAdvance
      reduced
      sound={SILENT}
    />,
  );
}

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
});

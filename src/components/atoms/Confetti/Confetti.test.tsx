import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Confetti, CONFETTI_MS } from './Confetti';
import { stubMedia } from '@/test-utils/media';

const original = window.matchMedia;
afterEach(() => {
  window.matchMedia = original;
  vi.useRealTimers();
});

describe('Confetti', () => {
  it('bursts once, hidden from assistive tech, then clears', () => {
    vi.useFakeTimers();
    render(<Confetti />);
    expect(screen.getByTestId('confetti')).toHaveAttribute('aria-hidden', 'true');
    act(() => void vi.advanceTimersByTime(CONFETTI_MS));
    expect(screen.queryByTestId('confetti')).toBeNull();
  });

  it('never renders under reduced motion', () => {
    stubMedia((q) => q.includes('prefers-reduced-motion'));
    render(<Confetti />);
    expect(screen.queryByTestId('confetti')).toBeNull();
  });
});

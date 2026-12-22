import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStepHeadingFocus } from './focus';

function Flow({ step }: { step: string | null }) {
  const heading = useStepHeadingFocus(step);
  return (
    <>
      <button type="button">Next</button>
      <h1 ref={heading} tabIndex={-1}>
        {step ?? 'Loading'}
      </h1>
    </>
  );
}

afterEach(() => vi.restoreAllMocks());

describe('useStepHeadingFocus', () => {
  it('not on the first step, nor while the form loads', () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender } = render(<Flow step={null} />);
    screen.getByRole('button', { name: 'Next' }).focus();
    rerender(<Flow step="help" />);
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    expect(scroll).not.toHaveBeenCalled();
  });

  it('every step change: scrolls to the top and focuses the heading', () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender } = render(<Flow step="help" />);
    screen.getByRole('button', { name: 'Next' }).focus();
    rerender(<Flow step="plans" />);
    expect(screen.getByRole('heading', { name: 'plans' })).toHaveFocus();
    expect(scroll).toHaveBeenCalledWith({ top: 0 });
  });

  it('the same step again (a re-render) leaves focus where it is', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender } = render(<Flow step="help" />);
    screen.getByRole('button', { name: 'Next' }).focus();
    rerender(<Flow step="help" />);
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });
});

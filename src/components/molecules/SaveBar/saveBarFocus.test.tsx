import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { focusOffSaveBar } from './saveBarFocus';

beforeEach(() => {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
});
afterEach(() => vi.restoreAllMocks());

function Panel() {
  return (
    <>
      <h2 tabIndex={-1}>Booking rules</h2>
      <input aria-label="Notice" />
      <div data-save-bar>
        <button type="button">Save changes</button>
      </div>
    </>
  );
}

const heading = () => screen.getByRole('heading', { name: 'Booking rules' });

describe('focusOffSaveBar', () => {
  it('focus on the bar moves to the heading as the bar goes', () => {
    render(<Panel />);
    screen.getByRole('button', { name: 'Save changes' }).focus();
    focusOffSaveBar(heading);
    expect(heading()).toHaveFocus();
  });

  it('focus already fallen to the page moves to the heading too', () => {
    render(<Panel />);
    focusOffSaveBar(heading);
    expect(heading()).toHaveFocus();
  });

  it('focus elsewhere in the form stays where it is', () => {
    render(<Panel />);
    const field = screen.getByRole('textbox', { name: 'Notice' });
    field.focus();
    focusOffSaveBar(heading);
    expect(field).toHaveFocus();
  });

  it('a heading inside a hidden tab is not focused', () => {
    render(
      <div hidden>
        <h2 tabIndex={-1}>Hidden</h2>
      </div>,
    );
    focusOffSaveBar(() => document.querySelector('h2'));
    expect(document.body).toHaveFocus();
  });
});

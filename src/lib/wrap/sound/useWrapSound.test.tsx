import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { installAudio } from './_test/fakeAudio';
import { firstTap } from './engine';
import { useWrapSound } from './useWrapSound';

function Speaker() {
  const sound = useWrapSound();
  return (
    <button type="button" aria-pressed={sound.on} onClick={sound.toggle}>
      Turn sound {sound.on ? 'off' : 'on'}
    </button>
  );
}

afterEach(() => vi.unstubAllGlobals());

it('re-renders the speaker button as sound turns on and off', async () => {
  sessionStorage.clear();
  installAudio();
  render(<Speaker />);
  const button = screen.getByRole('button');
  expect(button).toHaveAttribute('aria-pressed', 'false');

  act(() => firstTap());
  expect(button).toHaveAttribute('aria-pressed', 'true');

  await userEvent.click(button);
  expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(sessionStorage.getItem('efSound')).toBe('off');
});

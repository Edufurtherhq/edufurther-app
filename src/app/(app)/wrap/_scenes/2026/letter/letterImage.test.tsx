import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { goodness } from '../sceneTestKit';

/** The dialog's off-screen mount, as a test root. */
const mount = (node: ReactNode) => render(<>{node}</>).unmount;

// The capture needs a real browser: the seam is checked for what it is given.
const h = vi.hoisted(() => ({
  capture: vi.fn(async (node: HTMLElement, _o: unknown) => {
    h.drawn = node.cloneNode(true) as HTMLElement;
    return new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  }),
  download: vi.fn(),
  drawn: null as HTMLElement | null,
}));
vi.mock('@/lib/vendor/screenshot', () => ({ captureImage: h.capture }));
vi.mock('@/lib/utils/download', () => ({ downloadFile: h.download }));

const { downloadLetterPng } = await import('./letterImage');

beforeEach(() => {
  h.capture.mockClear();
  h.download.mockClear();
  h.drawn = null;
});

describe('the letter PNG (one rasteriser: vendor/screenshot)', () => {
  it('draws the final letter at rest, at 2×, as a PNG, and saves it by the wrap file rule', async () => {
    const l = goodness();
    await downloadLetterPng(l, mount);
    expect(h.capture).toHaveBeenCalledTimes(1);
    expect(h.capture.mock.calls[0]![1]).toEqual({ width: 390, height: 780, scale: 2, type: 'png' });
    const page = h.drawn!;
    expect(page.querySelector('article')).toHaveTextContent('To whom it may concern,');
    // A keepsake, not the screen: no seal hint, and no seal button to press.
    expect(page).not.toHaveTextContent(/press and hold/i);
    expect(page.querySelector('button')).toBeNull();
    expect(h.download).toHaveBeenCalledWith(
      'EduFurther-Wrap-2026-Goodness.png',
      expect.any(Uint8Array),
      'image/png',
    );
  });

  it('leaves nothing behind, drawn or failed', async () => {
    await downloadLetterPng(goodness(), mount);
    h.capture.mockRejectedValueOnce(new Error('blank'));
    await expect(downloadLetterPng(goodness(), mount)).rejects.toThrow('blank');
    expect(h.download).toHaveBeenCalledTimes(1);
    expect(document.querySelector('article')).toBeNull();
  });

  it('draws the one-height page: the footer, P.S. inside it, last in the card, after the body', async () => {
    const g = goodness();
    const l = {
      ...g,
      state: { ...g.state, ps: 'P.S. Goodness has set out to mentor 25 students.' },
    };
    await downloadLetterPng(l, mount);
    const card = h.drawn!.querySelector('article')!;
    const body = card.lastElementChild!;
    const footer = body.lastElementChild!;
    expect(footer).toHaveTextContent('With gratitude,');
    expect(footer).toHaveTextContent(/With thanks from \d+ mentees/);
    expect(footer.lastElementChild).toHaveTextContent(
      'P.S. Goodness has set out to mentor 25 students.',
    );
    expect(footer.previousElementSibling).toHaveTextContent('To whom it may concern,');
  });
});

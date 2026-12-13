import type { ReactNode } from 'react';
import { LOCAL_WRITES, type MountOffscreen, type SceneControls } from '../_engine/types';

/** Longer than any draw: past it, the page never came (the dialog closed). */
const MOUNT_MS = 5000;

/** A drawn page asks nothing of a letter around it: there is none. */
export function stillControls(answered: SceneControls['answered'] = () => undefined) {
  return {
    setMode: () => {},
    next: () => {},
    goTo: () => {},
    cue: () => {},
    cueState: () => {},
    firstTap: () => {},
    toast: () => {},
    answer: () => {},
    answered,
    ...LOCAL_WRITES,
  } satisfies SceneControls;
}

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/** Laid out (a card measures itself) and painted, before a capture reads it. */
export async function nextPaint(): Promise<void> {
  await frame();
  await frame();
}

/**
 * The wrap's one way to an image of a page drawn off screen: `draw` is
 * mounted in the dialog's own tree (`mount`), its page element handed back
 * through `place`, painted, captured through vendor/screenshot (loaded here,
 * on first use, the same chunk as the carousel's) and taken away again.
 * Nothing is sent anywhere. Every per-page image and the letter's PNG come
 * through here.
 */
export async function captureOffscreen(
  mount: MountOffscreen,
  draw: (place: (page: HTMLElement | null) => void) => ReactNode,
  size: { w: number; h: number },
  scale: number,
): Promise<Uint8Array<ArrayBuffer>> {
  // The dialog opens only once the wrap's faces are in (useWrapFontsReady);
  // this is for a face the page asks for late.
  await document.fonts?.ready;
  let placed: (page: HTMLElement) => void = () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const page = new Promise<HTMLElement>((resolve, reject) => {
    placed = resolve;
    timer = setTimeout(() => reject(new Error('the page did not draw')), MOUNT_MS);
  });
  const unmount = mount(
    draw((el) => {
      if (el) placed(el);
    }),
  );
  try {
    const node = await page;
    await nextPaint();
    const { captureImage } = await import('@/lib/vendor/screenshot');
    return await captureImage(node, { width: size.w, height: size.h, scale, type: 'png' });
  } finally {
    clearTimeout(timer);
    unmount();
  }
}

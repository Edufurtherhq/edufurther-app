'use client';

import { useSyncExternalStore } from 'react';
import { LETTER, STAGE, fitLetter, type Canvas, type Fit } from './fit';

const subscribe = (cb: () => void) => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};
// One key per size, so useSyncExternalStore sees a stable snapshot.
const read = () => `${window.innerWidth}x${window.innerHeight}`;
const server = () => '1440x900';

/** The window's size, live on resize. */
export function useViewport(): { w: number; h: number } {
  const key = useSyncExternalStore(subscribe, read, server);
  const [w, h] = key.split('x').map(Number);
  return { w: w ?? 1440, h: h ?? 900 };
}

/** The story's fit for the current window, live on resize. */
export function useFit(canvas: Canvas = LETTER, stage: Canvas | null = STAGE): Fit {
  const { w, h } = useViewport();
  return fitLetter(w, h, canvas, stage);
}

'use client';

import { useSyncExternalStore } from 'react';
import { fitLetter, type Fit } from './fit';

const subscribe = (cb: () => void) => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};
// One key per size, so useSyncExternalStore sees a stable snapshot.
const read = () => `${window.innerWidth}x${window.innerHeight}`;
const server = () => '1440x900';

/** The letter's fit for the current window, live on resize. */
export function useFit(): Fit {
  const key = useSyncExternalStore(subscribe, read, server);
  const [w, h] = key.split('x').map(Number);
  return fitLetter(w ?? 1440, h ?? 900);
}

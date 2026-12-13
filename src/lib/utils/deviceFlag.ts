'use client';

import { previewSessionId, previewStore } from '@/lib/api/data/previewStore';
import { useCallback, useSyncExternalStore } from 'react';

/**
 * Small choices remembered on this device, until there's a server setting for
 * them. A flag is a yes/no for one account (Mentee Home: "Getting started
 * hidden", "invite link shared"; PRD open question 1), keyed by the account's
 * opaque id, never anything personal. A choice is one of a few fixed values
 * for the device (the letter's layout). Storage can be missing or throw (a
 * private window, blocked site data): then the value reads as its default and
 * setting it lasts for the visit.
 */

const listeners = new Set<() => void>();
/** Visit-only values where storage refused them. Null = cleared. */
const memory = new Map<string, string | null>();
/**
 * Values set during one Preview as user session, read only while that same
 * session runs: ending the preview (or starting another) brings back the
 * device's own values without a reload (code review on #809).
 */
let preview: { sessionId: string; values: Map<string, string | null> } | null = null;

function readRaw(key: string): string | null {
  const sessionId = previewSessionId();
  if (sessionId && preview?.sessionId === sessionId && preview.values.has(key))
    return preview.values.get(key) ?? null;
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string | null) {
  // Preview as user: the value belongs to the previewed person, not this admin's
  // device, so it lasts for this preview session only (PRD, Read only: nothing
  // written).
  const sessionId = previewSessionId();
  if (sessionId) {
    if (preview?.sessionId !== sessionId) preview = { sessionId, values: new Map() };
    preview.values.set(key, value);
    listeners.forEach((l) => l());
    return;
  }
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    // Storage refused: kept in memory for this visit; nothing else depends on it.
    memory.set(key, value);
  }
  listeners.forEach((l) => l());
}

// Another tab's change arrives as a `storage` event, and a preview starting
// or ending changes which values apply: every value re-reads.
const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener('storage', l);
  const offPreview = previewStore.subscribe(l);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', l);
    offPreview();
  };
};

/** [on, set] for `flag` on this device for `userId`; false (and a no-op set) without an id. */
export function useDeviceFlag(
  flag: string,
  userId: string | null,
): [boolean, (on: boolean) => void] {
  const key = userId ? `ef-${flag}-${userId}` : null;
  const on = useSyncExternalStore(
    subscribe,
    () => (key ? readRaw(key) === '1' : false),
    () => false,
  );
  const set = useCallback(
    (v: boolean) => {
      if (key) writeRaw(key, v ? '1' : null);
    },
    [key],
  );
  return [on, set];
}

/**
 * [value, set] for one device-wide choice stored under `key`. A stored value
 * outside `options` reads as `fallback`, and so does the server render, so
 * the first paint never depends on storage.
 */
export function useDeviceChoice<T extends string>(
  key: string,
  options: readonly T[],
  fallback: T,
): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => options.find((o) => o === readRaw(key)) ?? fallback,
    () => fallback,
  );
  const set = useCallback((v: T) => writeRaw(key, v), [key]);
  return [value, set];
}

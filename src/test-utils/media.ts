/**
 * `window.matchMedia` for tests (jsdom has none; `vitest.setup.ts` answers
 * every query "no"). `matches` is read live, so a test can flip a flag and
 * call `change()` to tell the listeners, as a resize does.
 */
function mediaList(matches: (query: string) => boolean, listeners: Set<() => void>) {
  return (query: string) =>
    ({
      media: query,
      get matches() {
        return matches(query);
      },
      onchange: null,
      addEventListener: (_: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

/** Replaces `matchMedia` until something else does; `change()` tells its listeners. */
export function stubMedia(matches: (query: string) => boolean) {
  const listeners = new Set<() => void>();
  window.matchMedia = mediaList(matches, listeners);
  return { change: () => listeners.forEach((l) => l()) };
}

/** The same as a spy, so `vi.restoreAllMocks()` (or `.mockRestore()`) puts the default back. */
export function spyMedia(matches: (query: string) => boolean) {
  return vi.spyOn(window, 'matchMedia').mockImplementation(mediaList(matches, new Set()));
}

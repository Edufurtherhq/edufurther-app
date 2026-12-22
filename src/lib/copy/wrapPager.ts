/** The story pager's controls, the same in the mentor letter and the Platform wrap. */
export const WRAP_PAGER_COPY = {
  page: (n: number, of: number) => `Page ${n} of ${of}`,
  prev: 'Previous page',
  next: 'Next page',
  // A toggle: one name, its state is aria-pressed.
  sound: 'Sound',
  pause: 'Pause',
  play: 'Play',
} as const;

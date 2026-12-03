/**
 * `work`, or null once `ms` have passed, whichever comes first: a step that
 * stalls (a worker that never answers, a server that hangs) can't hold its
 * caller up. The work itself isn't cancelled; its answer is just not waited for.
 * The timer is cleared once either side settles, so nothing is left waiting.
 */
export function within<T>(ms: number, work: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((r) => {
    timer = setTimeout(() => r(null), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

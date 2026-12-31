const QUIET_AFTER_MS = 2500;

/** When the browser is next idle, within 3 s. */
export function onIdle(run: () => void) {
  const ric = window.requestIdleCallback;
  if (ric) ric(run, { timeout: 3000 });
  else setTimeout(run, 0);
}

/**
 * Once the page has loaded and gone quiet, so code fetched then never competes
 * with the page for the network.
 */
export function whenQuiet(run: () => void) {
  const afterLoad = () => setTimeout(() => onIdle(run), QUIET_AFTER_MS);
  if (document.readyState === 'complete') afterLoad();
  else window.addEventListener('load', afterLoad, { once: true });
}

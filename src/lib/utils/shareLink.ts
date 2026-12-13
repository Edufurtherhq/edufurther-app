/**
 * How a share ended: the device's share sheet took it (`native`), it was
 * copied instead (`copy`), the copy failed (`failed`), or the person closed
 * the share sheet (`dismissed`, not a failure: nothing more happens).
 */
export type ShareOutcome = 'native' | 'copy' | 'failed' | 'dismissed';

/**
 * Share with the device's share sheet where there is one, else copy (the
 * one rule for every Share button: LinkSharePanel, the Platform wrap).
 * `copy` puts the link on the clipboard and says whether it did.
 *
 * The share sheet is checked first, so the fallback copy still runs inside
 * the click: after a refused share the gesture is spent and Safari would
 * refuse the copy too. A share that fails for any reason but a dismissal
 * falls back to copying, as no share sheet at all does.
 */
export async function shareOrCopy(
  payload: ShareData,
  copy: () => Promise<boolean>,
): Promise<ShareOutcome> {
  const viaCopy = async () => ((await copy()) ? 'copy' : 'failed');
  if (typeof navigator.share !== 'function' || navigator.canShare?.(payload) === false) {
    return viaCopy();
  }
  try {
    await navigator.share(payload);
    return 'native';
  } catch (e) {
    if ((e as { name?: string } | null)?.name === 'AbortError') return 'dismissed';
    return viaCopy();
  }
}

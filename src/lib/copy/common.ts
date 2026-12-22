/**
 * Lines said the same way on every screen, and the plural helpers. Kept small
 * on purpose: any client file may import it without pulling a screen's copy
 * into its bundle (performance budgets). Area copy stays in its own file.
 */

/** A write or read that needs the network, refused while offline. */
export const OFFLINE_RETRY = 'You’re offline. Try again when you’re back online.';

/** A form's save refused while offline: what's typed is kept. */
export const OFFLINE_KEPT =
  'You’re offline. Your changes are still here. Try again when you’re back online.';

/** A read or write our side failed, with nothing more specific to say. */
export const SERVER_FAILED = 'Something went wrong on our side. Try again in a moment.';

/** A save that failed with nothing more specific to say. */
export const SAVE_FAILED = 'That didn’t save. Try again.';

/** Above Save or Continue, pressed with required answers missing. */
export const FILL_REQUIRED = 'Fill in the required fields to continue.';

/** The body under a failed load. */
export const CHECK_CONNECTION = 'Check your connection and try again.';

/** "1 day", "3 days": the count and its word, singular at exactly one. */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${pluralWord(n, one, many)}`;

/** "day", "days": the word alone, for a count shown apart from it. */
export const pluralWord = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

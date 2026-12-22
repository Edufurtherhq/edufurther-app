import { plural } from './common';

/**
 * The Messages nav badge's meaning, read after "Messages". Apart from
 * lib/copy/messages, so the shell (on every page) never loads Messages' words.
 */
export const MESSAGES_NAV_COPY = {
  count: (n: number) => plural(n, 'unread chat'),
} as const;

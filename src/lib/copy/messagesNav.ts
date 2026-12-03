/**
 * The Messages nav badge's meaning, read after "Messages". Apart from
 * lib/copy/messages, so the shell (on every page) never loads Messages' words.
 */
export const MESSAGES_NAV_COPY = {
  count: (n: number) => (n === 1 ? '1 unread message' : `${n} unread messages`),
} as const;

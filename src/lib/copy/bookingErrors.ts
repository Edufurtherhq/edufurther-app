/**
 * A booking the API refused, in our words (never the server's `detail`). The
 * three limits (backend #342, copy approved by the owner) stand on their own
 * in the generic error mapper; the booking flow adds the line on what to do.
 * None suggests cancelling or another time, which would be refused the same way.
 */
export const BOOKING_LIMIT_COPY = {
  overlap: 'This time overlaps with another session you have.',
  limitReached: 'You already have 2 sessions pending or coming up.',
  withMentor: 'You already have a session pending or coming up with this mentor.',
} as const;

export const BOOKING_ERROR_COPY = {
  unauthorized: 'Log in to book this session.',
  conflict: 'That time was just taken. Pick another time.',
  validation: 'That time isn’t available any more. Pick another time.',
  // PROVISIONAL copy, design request #37.
  noCredit: 'You’re out of credits, so this session can’t be booked yet.',
  limitReached: `${BOOKING_LIMIT_COPY.limitReached} You can book another once one of them has taken place.`,
  withMentor: `${BOOKING_LIMIT_COPY.withMentor} You can book them again after it.`,
  notFound: 'This session can’t be booked any more.',
  failed: (why: string) => `We couldn’t send your request. ${why} Try again.`,
} as const;

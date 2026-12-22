/**
 * The credit ladder's words (decision 370, owner 2026-11-25; design "Credits
 * Ladder Direction"): the credits card and Home's invite card share the title.
 */
export const LADDER_COPY = {
  title: 'Earn up to 3 credits a month',
  steps: {
    profile: 'Finish your profile',
    session: 'Attend a session',
    friend: 'A friend joins',
  },
  friendSub: 'Invite a friend. It counts once they finish their profile.',
  allDone: 'You’ve earned 3 credits a month',
  seeHow: 'See how',
  hide: 'Hide',
} as const;

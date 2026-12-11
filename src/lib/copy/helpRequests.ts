/**
 * Feature requests (Feature requests.dc.html): every word on /help/requests
 * and a request's page. Error and limit lines are ours (the design draws the
 * load error only), in the same plain voice.
 */
export const REQUESTS_COPY = {
  title: 'Feature requests',
  subtitle: 'Vote for what you want next, or ask for something new.',
  request: 'Request a feature',
  sortLabel: 'Sort requests',
  sorts: { top: 'Most votes', new: 'Newest' },
  hint: 'Vote for the ones you want most. We read every request.',
  loading: 'Loading feature requests',
  error: {
    title: 'We couldn’t load feature requests',
    body: 'Check your connection and try again. You can still message the team below.',
    retry: 'Try again',
  },
  empty: {
    title: 'No requests yet',
    body: 'Be the first to tell us what would make EduFurther better for you.',
  },
  comments: (n: number) => (n === 1 ? '1 comment' : `${n} comments`),
  votes: (n: number) => (n === 1 ? '1 vote' : `${n} votes`),
  voteFailed: 'We couldn’t save your vote. Try again.',
} as const;

export const REQUEST_DETAIL_COPY = {
  back: 'Feature requests',
  requested: (when: string) => `Requested ${when}`,
  noComments: 'No comments yet. Add why this matters to you.',
  team: 'Team',
  commentLabel: 'Add a comment',
  commentPlaceholder: 'What would this help you do?',
  commentTooShort: 'Write at least 3 characters.',
  post: 'Post comment',
  posted: 'Comment posted',
  commentFailed: 'We couldn’t post your comment. Try again.',
  loading: 'Loading the request',
  error: { title: 'We couldn’t load this request' },
  notFound: {
    title: 'We couldn’t find that request',
    body: 'It may have been removed. Every other request is still on the list.',
    action: 'See all requests',
  },
} as const;

export const REQUEST_FORM_COPY = {
  title: 'Request a feature',
  subtitle: 'Tell us what would make EduFurther better for you.',
  titleLabel: 'What would you like?',
  titlePlaceholder: 'For example: remind me by WhatsApp',
  titleHint: 'One short line.',
  titleMissing: 'Add a short line about what you’d like.',
  similar: 'Someone may have asked for this already',
  vote: 'Vote',
  voted: 'Voted',
  notWorking: 'Something not working?',
  typeLabel: 'Type',
  areaLabel: 'Part of the app',
  /** "App" is no one part in particular. */
  areaName: (area: string) => (area === 'App' ? 'The whole app' : area),
  detailsLabel: 'Tell us more (optional)',
  detailsPlaceholder: 'What are you trying to do? What gets in the way?',
  privacy: 'Other members can see your request, your first name and your comments.',
  cancel: 'Cancel',
  send: 'Send request',
  sent: 'Thanks. Your request is on the board.',
  sentForCheck: 'Thanks. Your request goes on the board once we’ve checked it.',
  failed: 'We couldn’t send your request. Try again.',
} as const;

/** A 429 from a write: today's limit (5 requests, 30 comments). */
export const DAILY_LIMIT_REACHED = 'You’ve reached today’s limit. Try again tomorrow.';

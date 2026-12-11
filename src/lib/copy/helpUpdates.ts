/**
 * What's new page (/help/whats-new) copy, from Whats new.dc.html. Not the
 * release tours' copy (lib/copy/whatsNew): those are one-off announcements on
 * Home; this page is the running list of updates and what's coming.
 */
export const UPDATES_COPY = {
  title: 'What’s new',
  subtitle: 'Updates to EduFurther and what we’re working on.',
  latest: 'Latest updates',
  coming: 'Coming next',
  comingLine: 'What we’re working on. Your votes help decide what’s next.',
  seeRequests: 'See feature requests',
  loading: 'Loading updates',
  errorTitle: 'We couldn’t load updates',
  errorBody: 'Check your connection and try again. You can still message the team below.',
  retry: 'Try again',
  emptyTitle: 'Nothing new yet',
  emptyBody: 'Updates and what we’re working on will show here.',
} as const;

/** A guest or a failed /me (ours, undesigned: Help is for signed-in members, owner 2026-12-10). */
export const UPDATES_GATE = {
  illustration: 'dashboard',
  guestTitle: 'Log in to see what’s new',
  guestDescription: 'Updates to EduFurther and what we’re working on.',
} as const;

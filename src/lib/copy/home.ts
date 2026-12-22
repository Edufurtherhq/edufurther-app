import { CHECK_CONNECTION, plural } from './common';
import { LADDER_COPY } from './creditLadder';

/**
 * Mentee Home's new-mentee words (Mentee Dashboard v2.dc.html, newHome
 * nextStep; PRD "Mentee Home", founder changes of 25 Oct). Reviewed with
 * edufurther-ux-writer: sentence case, no em dashes.
 */

export const NEW_SUBLINE = {
  incomplete: 'Let’s set you up for a great first session.',
  ready: 'You’re all set. Let’s book your first session.',
  requested: 'Your first session is requested.',
  booked: 'Your first session is booked.',
} as const;

/** "Requested with Mariam · Thu, Oct 15, 6:00 pm", or "Booked with …" once confirmed. */
export const withLine = (confirmed: boolean, first: string, when: string) =>
  `${confirmed ? 'Booked' : 'Requested'} with ${first} · ${when}`;

export const INVITE_COPY = {
  // Decision 370 (owner 2026-11-25): each step adds 1 credit a month, up to 3,
  // in the credits card's words.
  title: LADDER_COPY.title,
  body: 'Invite a friend who’s on this journey with you. Once they finish their profile, you get 1 more credit a month, up to 3.',
  friendJoined:
    'Your friend joined, so you get 1 more credit a month. Attend your first session to get another.',
  unlocked:
    'Think of someone you’d love to walk this path with. Give them a free first session with a mentor who’s been where they want to go.',
} as const;

export const NEXT_STEP = {
  incomplete: {
    kicker: 'Your next step',
    kickerLeft: 'One step left',
    title: 'Finish your profile for better matches',
    body: 'Mentors read your profile before a session, so they can come prepared for your goal.',
    meter: (n: number, next: string | null) =>
      next ? `${n} of 4 done · Next: ${next}` : `${n} of 4 done`,
    action: 'Complete profile',
  },
  ready: {
    kicker: (n: number) => `${plural(n, 'credit')} ready`,
    title: 'Book your first session',
    body: (goal: string | null) =>
      goal
        ? `Your profile is complete. Pick a mentor who has already done what you’re aiming for: ${goal}.`
        : 'Your profile is complete. Pick a mentor who has already done what you’re aiming for.',
    action: 'Choose your mentor',
  },
} as const;

/** Why the profile matters: the profile sheet's subtitle, and the next step's note on Home. */
const PROFILE_WHY = 'Mentors read this before your session';

export const GETTING_STARTED = {
  title: 'Getting started',
  count: (n: number) => `${n} of 4 done`,
  hide: 'Hide',
  hidden: 'Getting started hidden',
  undo: 'Undo',
  account: 'Create your account',
  profile: 'Complete your profile',
  book: 'Book your first session',
  invite: 'Invite a friend',
  done: 'Done',
  details: (n: number) => `${n} of 4 details done`,
  // HomeAfterSkip.dc.html (owner 2026-11-18): the picked-out next step says why.
  detailsWhy: (n: number) => `${n} of 4 details done · ${PROFILE_WHY}`,
  starter: 'Free with your starter credit',
  invitedNote: {
    unlocked: 'Friend joined ✓ · First session ✓ · You’ve earned 3 credits a month',
    friendJoined: 'Friend joined ✓ · Next: attend your first session',
    shared: 'Link shared · It counts once your friend finishes their profile',
    none: 'Get 1 more credit a month',
  },
} as const;

export const PROFILE_SHEET = {
  title: 'Your profile',
  subtitle: `${PROFILE_WHY}.`,
  count: (n: number) => `${n} of 4 done`,
  next: (field: string) => `Next: ${field}`,
  ready: 'Ready for your first session',
  /** After a first completed session, "first session" no longer fits. */
  complete: 'Your profile is complete',
  addEducation: 'Add your most recent education',
  notAdded: 'Not added yet',
  drafted: 'Short bio · drafted for you, review it',
  bioPlaceholder: 'Your background and why this goal matters to you',
  add: 'Add',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  saveFailed: 'We couldn’t save your bio. Your text is still here, so try again.',
  choose: 'Choose your mentor',
} as const;

/** The full Home's Profile strength tips: one per missing detail, as an action. */
export const PROFILE_TIPS = {
  target: 'Add what you’re applying for',
  help: 'Add what you need help with',
  education: 'Add your education',
  bio: 'Add a short bio',
} as const;

/** Onboarded with no goal and no credits: finishing the answers pays one (owner, 21 Nov 2026). */
export const COMPLETE_FOR_CREDIT = 'Complete your profile and get credit to book a session.';

export const MENTORS_FOR_GOAL = 'Mentors for your goal';

/**
 * `/` when the server couldn't tell who is signed in and the browser's own
 * /me failed too (HomeResolver). Same words as the other load failures.
 */
export const HOME_RESOLVE_COPY = {
  errorTitle: 'We couldn’t open your home',
  errorBody: CHECK_CONNECTION,
  retry: 'Try again',
} as const;

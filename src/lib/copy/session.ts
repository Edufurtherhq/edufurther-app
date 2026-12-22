/**
 * Session Join copy (`/sessions/[id]`): Session Join.dc.html's 19 Oct copy
 * pass, with the founder's changes (PRD Session Join, Oct 21): first names,
 * never pronouns; no "Booking pauses after 3."; no "we've told". Reviewed with
 * edufurther-ux-writer; no em dashes.
 */

import type { MissedReasonCode } from '@/lib/api/data/missedReason';
import { roleWord, supportMailBody, type SupportPerson } from '@/lib/utils/mailto';

export const LOBBY_COPY = {
  /** Someone not in the call; the call page says "Not here yet" (CALL_COPY.panel.notYet). */
  notInCall: 'Not in the call yet',
  /** Under the locked Join button. */
  joinLockedHint: (min: number) => `The button becomes active ${min} minutes before the start.`,
  /** Join again, for someone who has been in. */
  rejoin: 'Rejoin call',
  /** Under Join in the installed iPhone app, for Google Meet (ADR 0013). */
  meetInSafariHint: 'Opens Google Meet in Safari, where you’re signed in.',
  /**
   * Under Join for Google Meet, naming the address the invite went to: Meet
   * lets a guest straight in only when their Google account matches it, and
   * otherwise they wait for the host to admit them (owner, 21 Nov 2026).
   */
  meetAccountHint: (email: string) => `Join with the Google account ${email}.`,
  /** The same, in the installed iPhone app, where Join hands the call to Safari. */
  meetInSafariAccountHint: (email: string) =>
    `Opens in Safari. Join with the Google account ${email}.`,
  /**
   * Under Join on a phone, for EduFurther video: a phone pauses a web page's
   * camera and mic once it is off screen (owner, 19 Nov 2026).
   */
  dailyPhoneHint: 'Keep the call on screen, or your phone pauses your camera and mic.',
  /** Both roles (PRD fix 1). */
  cancel: 'Cancel',
  /** The pill when a move canceled the session but couldn’t book the new time. */
  canceled: 'Canceled',
  /** Between the end and the attendance ruling (the settling phase). */
  settlingNote:
    'You’ve finished this session. We’re confirming who joined. Your booking updates when that’s done.',
  /**
   * Join's label once the call's tab has closed by itself twice: Join opens in
   * this tab instead (owner, 12 Dec 2026, after the 11 Dec Android incident).
   */
  joinInThisTab: 'Join in this tab',
} as const;

/**
 * The line under Join when the call didn't open (owner, 12 Dec 2026): the
 * call's tab closed by itself within seconds, or there was still no link.
 */
export const JOIN_PROBLEM_COPY = {
  /** The call's tab closed by itself, the first time. */
  bounced: 'The call didn’t open. Press Join to try again.',
  /** The second time and after: Join now opens in this tab. */
  bouncedAgain: 'The call still didn’t open. Join in this tab instead.',
  /** A second "no way in" on the same page. */
  nolinkAgain: 'There’s still no way into this call. Contact support and we’ll get you in.',
  /** Before the support link, after a repeated problem. */
  stillStuck: 'Still stuck?',
} as const;

export const SUPPORT_FOOTER_COPY = {
  lead: 'Having a problem?',
  link: 'Contact support',
} as const;

/**
 * The footer's prefilled email to support (PRD: Frame), for `supportHref`.
 * `when` names its zone ("Mon, Sep 28, 6:00 – 6:30 pm Lagos (WAT)"): the page's
 * switcher may show another zone than the one support would assume.
 */
export function sessionSupportRequest(session: { sessionName: string; when: string }) {
  return {
    subject: (name: string) => `Session: please help (${name})`,
    body: (p: SupportPerson) =>
      supportMailBody(
        ['I had a problem with my session.', '', 'What happened:', '- '],
        [
          `Session: ${session.sessionName}, ${session.when}`,
          `Name: ${p.name}`,
          `Role: ${roleWord(p.mentor)}`,
        ],
        p,
      ),
  };
}

/** Getting ready: the answers card, the quick guide and the phone buttons. */
export const PREP_COPY = {
  guideTitle: 'Quick guide',
  answersSub: {
    mentee: (mentorFirst: string) => `Your answers from booking. ${mentorFirst} sees them too.`,
    mentor: (menteeFirst: string) => `From ${menteeFirst}’s booking answers.`,
  },
  answersButton: {
    mentee: 'Your response',
    mentor: (menteeFirst: string) => `${menteeFirst}’s response`,
  },
  tips: {
    goal: {
      title: 'One clear goal',
      body: (minutes: number) =>
        `It helps to bring your questions and any drafts you’d like feedback on. You have ${minutes} minutes.`,
    },
    response: {
      title: (menteeFirst: string) => `Check ${menteeFirst}’s response`,
      body: (menteeFirst: string) =>
        `A quick look before the call helps you plan the session around what ${menteeFirst} needs.`,
    },
    setup: {
      title: 'Your setup',
      body: 'A quiet spot, headphones and a steady connection make the call easier for both of you.',
    },
    // PRD fix 1. No deadline on the row: no number rather than a guessed one.
    plans: {
      title: 'If plans change',
      body: {
        mentee: (hours: number) =>
          `Need another time? Use Cancel. Moving it at least ${hours} hours before lets someone else book this time.`,
        mentor: (hours: number) =>
          `Canceling at least ${hours} hours before lets someone else book the time.`,
      },
      bodyNoWindow: {
        mentee:
          'Need another time? Use Cancel. Moving it in good time lets someone else book this time.',
        mentor: 'Canceling in good time lets someone else book the time.',
      },
    },
  },
} as const;

/** The outcome under the lobby once a session has settled. */
export const OUTCOME_COPY = {
  reviewTitle: (mentorFirst: string) => `How was your session with ${mentorFirst}?`,
  reviewBody: 'Your review helps other mentees pick the right mentor.',
  reviewThanks: (mentorFirst: string) => `Thanks, your review is on ${mentorFirst}’s profile.`,
  reviewCheckFailed: 'We couldn’t check whether you can review this session.',
  complete: (otherFirst: string) => `Your session with ${otherFirst} is complete.`,
  leaveReview: 'Leave a review',
  bookAgain: 'Book again',
  tryAgain: 'Try again',
  goHome: 'Go to Home',
  goBookings: 'Go to Bookings',
  findMentor: 'Find another mentor',
  bookAnother: 'Book another time',
  bookMentorAgain: (mentorFirst: string) => `Book ${mentorFirst} again`,
  missed: {
    youMissed: 'You missed this session',
    didntJoin: (first: string) => `${first} didn’t join`,
    neither: 'Neither of you joined',
    unknownTitle: 'This session was missed',
    unknownBody: 'We don’t have a record of who joined.',
    // Mentee viewer.
    menteeMissed: (mentorFirst: string, min: number) =>
      `${mentorFirst} waited ${min} minutes from the start. The credit for this session is used, and it counts as a missed session.`,
    mentorMissedForMentee: 'Your credit is back.',
    neitherForMentee: (min: number) =>
      `Neither of you joined within ${min} minutes of the start, so the credit for this session is used.`,
    // Mentor viewer.
    menteeMissedForMentor: (min: number) =>
      `You waited ${min} minutes from the start, so this counts as a completed session for you.`,
    mentorMissed: (menteeFirst: string, min: number) =>
      `${menteeFirst} waited ${min} minutes from the start, so ${menteeFirst}’s credit is back.`,
    neitherForMentor: (menteeFirst: string, min: number) =>
      `Neither of you joined within ${min} minutes of the start, so ${menteeFirst}’s credit for this session is used.`,
  },
} as const;

/**
 * How long a party is waited for before they count as absent, when the row
 * has no `join_closes_at` to read it from (older rows): the backend's
 * `JOIN_CLOSES`, 15 minutes after the start (the PRD's "10" predates it).
 */
export const MISSED_WAIT_FALLBACK_MIN = 15;

/**
 * The missed-reason form (PRD Session Join, Missed): internal only (founder,
 * Oct 21), so no "{First} sees your answer" hint, and the thanks says nothing
 * about sharing. The codes are the backend's.
 */
export const MISSED_REASON_COPY = {
  question: 'What happened?',
  options: [
    { value: 'forgot', label: 'Forgot the time' },
    { value: 'technical', label: 'Technical problem' },
    { value: 'emergency', label: 'Emergency' },
    { value: 'wrong_time_zone', label: 'Wrong time zone' },
    { value: 'other', label: 'Other' },
  ] satisfies readonly { value: MissedReasonCode; label: string }[],
  placeholder: 'Anything else we should know? (optional)',
  send: 'Send',
  thanks: 'Thanks for letting us know.',
  failed: 'We couldn’t send that. Try again in a moment.',
  /** The session doesn't take a reason from this viewer (a refusal a retry can't change). */
  closed: 'This session isn’t taking a reason from you.',
  /** The longest note the backend takes. */
  noteMax: 1000,
} as const;

/** A missed reason's code in the form's own words; an unknown code reads as itself. */
export const missedReasonLabel = (code: string) =>
  MISSED_REASON_COPY.options.find((o) => o.value === code)?.label ?? code;

/**
 * The call page (`/sessions/[id]/call`, Session Join.dc.html "Call in the
 * page": `CM`, the left state and the leave confirm). The design's words. The
 * browser message ends at its first sentence unless a move to Google Meet is
 * on offer (TROUBLE_COPY.browserBody, decision 392). Joining-closed's body is
 * the session page's own rule (`joiningClosedNote`). No em dashes.
 */
/** "33 min left": the call's header, the phone's line and the moved session's clock. */
export const minLeft = (minutes: number) => `${minutes} min left`;

/** After the scheduled end, while the backend's grace keeps rejoining open (owner, QA D2). */
const REJOIN_AFTER_END = 'You can still rejoin for a short while.';

export const CALL_COPY = {
  connecting: { title: 'Starting your call…' },
  permission: {
    title: 'Allow your camera and microphone',
    body: (first: string) =>
      `Your browser will ask in a moment. Choose Allow so ${first} can see and hear you.`,
  },
  blocked: {
    title: 'Your camera and microphone are blocked',
    body: 'Select the camera icon in your browser’s address bar and choose Allow.',
  },
  inUse: {
    title: 'Another app is using your camera or mic',
    body: 'Close other apps that use them, like Zoom or Teams, then try again.',
  },
  notFound: {
    title: 'We can’t find a camera or microphone',
    body: 'Check one is plugged in and turned on, then try again.',
  },
  failed: {
    title: 'The call didn’t load',
    body: 'This can happen on a slow or work network.',
  },
  /** Daily turned the join down (removed, full, no room): not the network's fault. */
  joinError: {
    title: 'We couldn’t get you into the call',
    body: 'Try again in a moment.',
  },
  browser: {
    title: 'This browser can’t run the call',
    body: 'Open this page in the latest Chrome or Safari browser.',
  },
  closed: {
    title: 'Joining has closed',
    /** A row with no window to name. */
    fallback: 'Joining has closed for this session.',
    back: 'Back to the session',
  },
  tryAgain: 'Try again',
  left: {
    title: 'You left the call',
    /** `over`: past the scheduled end, in the rejoin grace. */
    body: (first: string, over = false) =>
      `${first} is still in the call. ${over ? REJOIN_AFTER_END : 'You can rejoin until the session ends.'}`,
    /** The other person isn't in the call either. */
    bodyAlone: (over = false) =>
      over ? REJOIN_AFTER_END : 'You can rejoin until the session ends.',
    leftAt: (time: string) => `Left at ${time}`,
    rejoin: 'Rejoin call',
    done: 'I’m done',
    endedTitle: 'This session has ended for you',
    endedBody: 'We’re confirming who joined. Your booking updates when that’s done.',
    ended: 'Ended',
    bookings: 'Go to Bookings',
  },
  leave: {
    title: 'Leave the call?',
    body: 'Going to Bookings ends the call for you. You can rejoin from this page until the session ends.',
    stay: 'Stay in the call',
    confirm: 'Leave call',
  },
  header: {
    bookings: 'Go to Bookings',
    /** Before the start (QA D3): the call page draws the session's phase, as the session page does. */
    starts: (time: string) => `Starts at ${time}`,
    ends: (time: string, minutesLeft: number) => `Ends ${time} · ${minLeft(minutesLeft)}`,
    /** After the scheduled end, while rejoining stays open for a grace (owner, QA D2). */
    ended: (time: string) => `Ended at ${time} · ${REJOIN_AFTER_END}`,
    infoShow: 'Session info',
    infoHide: 'Hide session info',
    /** The phone's button: its visible word is "Info". */
    info: 'Info',
  },
  panel: {
    title: 'Session info',
    close: 'Close session info',
    inCall: 'In this call',
    here: 'Here now',
    /** Google Meet can't say who is in: the Join press. */
    joined: 'Joined',
    notYet: 'Not here yet',
  },
  /** The iframe's name for screen readers. */
  frame: 'Video call',
} as const;

/**
 * When the EduFurther video call won't open (decision 392; Session Join.dc.html
 * `trouble` and the call page's move card, Option B, owner 22 Dec 2026). The
 * design's words. No em dashes; ↗ on every action that opens a new tab.
 */
/** Move to Google Meet: the button, the link and the confirm (drawn with ↗ where it opens a new tab). */
const MOVE = 'Move to Google Meet';
/** The ask, on the session page once tries are used up and on the call's card. */
const moveAndTell = (first: string) => `${MOVE}, and we’ll tell ${first}.`;

export const TROUBLE_COPY = {
  /** The viewer's own call didn't open. */
  mine: {
    title: 'The call didn’t open',
    body: 'Try again. If it still won’t open, you can move this session to Google Meet.',
  },
  /** After two more tries in this browser. */
  mineAgain: {
    title: 'The call still didn’t open',
    body: moveAndTell,
  },
  tryAgain: 'Try again',
  move: MOVE,
  stillNot: 'Still not opening?',
  onceMore: 'Want to try EduFurther video once more?',
  presence: {
    mine: 'Couldn’t get in',
    other: 'Can’t get in',
    /** The other person, while the viewer's call won't open. */
    inCall: 'In the call',
  },
  moved: {
    pill: 'Now on Google Meet',
    /** Before the tab's own title, on both pages. */
    tabPrefix: 'Moved to Google Meet · ',
    /** Who couldn't get in; neutral when this page never saw which of you it was. */
    why: (who: 'mine' | 'other' | null, first: string) =>
      who === 'other'
        ? `${first} couldn’t get into the EduFurther call`
        : who === 'mine'
          ? 'You couldn’t get into the EduFurther call'
          : 'The EduFurther call didn’t open',
    /** Under the "In session" clock. */
    sub: (minutesLeft: number, why: string) => `${minLeft(minutesLeft)} · ${why}`,
    /** The call page, once the session has moved. */
    callTitle: 'This session moved to Google Meet',
    callBody: (why: string) => `${why}. Join on Google Meet.`,
  },
  /** Moving while the other person is in the EduFurther call. */
  confirm: {
    /** `sameWindow`: the installed iPhone app, where it opens in this window. */
    title: (sameWindow: boolean) => (sameWindow ? `${MOVE}?` : `${MOVE} in a new tab?`),
    body: (first: string) =>
      `${first} is in the EduFurther call now. If you move, we’ll ask ${first} to join you on Google Meet.`,
    /** The session page's safe choice. */
    notNow: 'Not now',
    /** The call page's. */
    stay: 'Stay in the call',
  },
  /**
   * The other person's call isn't opening: the card over the call, and on the
   * session page the line over the move link (with a full stop).
   */
  card: {
    title: (first: string) => `${first} can’t get into the call`,
    body: moveAndTell,
    /** As Notice's ×. */
    dismiss: 'Dismiss',
  },
  /** Why the move route sent the page back (`?enter=`). */
  refused: {
    nomove: 'This session can’t move to Google Meet right now. Try joining here again.',
    movefailed: 'We couldn’t move this session to Google Meet. Try again in a moment.',
    /** No calendar event to add a Meet to (`/problems/no-meet-fallback`): never will. */
    nomeet: 'This session can’t move to Google Meet. Contact support and we’ll help you meet.',
    /** Cut off before the move answered. */
    moveunknown: 'We couldn’t tell if this session moved. Refresh the page to check.',
  },
  /** The call page's browser message, once a move is on offer. */
  browserBody:
    'Open this page in the latest Chrome or Safari browser, or move this session to Google Meet.',
} as const;

/**
 * The mentee's move (PRD fix 1; CancelModal.dc.html `move`, viewer mentee):
 * the design's strings, and ours where it draws nothing, reviewed with
 * edufurther-ux-writer. No em dashes.
 */
export const MOVE_COPY = {
  title: 'Move this session?',
  /** "Your session with **{Name}** is on **{date}** at **{start}**. …", the bold runs between. */
  lead: {
    before: 'Your session with ',
    on: ' is on ',
    at: ' at ',
    after: '. Pick a new time, or switch this off to cancel.',
  },
  /** The dialog's busy region while the session type is read. */
  loading: 'Getting your options ready',
  switchTitle: (first: string) => `Book a new time with ${first}`,
  switchSub: (first: string, request: boolean) =>
    request
      ? `From ${first}’s open times. Sent as a request, and your current time is released now.`
      : `From ${first}’s open times. It moves right away, same credit.`,
  pickerLabel: 'New time',
  keep: 'Keep session',
  confirm: (request: boolean) => (request ? 'Send request' : 'Move session'),
  /** Bookings' live region, once a move sent as a request has landed. */
  requestSent: (first: string) => `Request sent to ${first}. It’s on Pending now.`,
  /** A press with no time picked. */
  pickFirst: 'Pick a time, or switch this off to cancel instead.',
  /** The picker with nothing to show, mentee side. */
  slots: (first: string) => ({
    error: `We couldn’t load ${first}’s open times just now.`,
    unknown: `We can’t show ${first}’s open times for this session right now.`,
    empty: `${first} has no open times for this session right now, so there’s nothing to move it to.`,
  }),
  /** A refused move: the server changes nothing, so every refusal says so. */
  nothingChanged: 'Nothing has changed.',
  slotTaken: 'That time was just taken. Nothing has changed. Pick another time.',
  /** 409 move-too-late: inside the refund window a confirmed session can only be canceled. */
  tooLate:
    'It’s now too close to the session to move it. Nothing has changed. Switch this off to cancel instead.',
  /** 404: no longer a session of theirs to move. */
  gone: 'This session can’t be moved any more. Nothing has changed.',
  failed: 'We couldn’t move your session. Nothing has changed. Try again in a moment.',
} as const;

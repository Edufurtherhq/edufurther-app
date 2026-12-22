import type { ComponentProps } from 'react';
import { followLabel, type FollowLink } from '@/components/atoms/ExternalLink/ExternalLink';
import type { SessionLobby } from '@/components/organisms/SessionLobby/SessionLobby';
import type { GuideTip } from '@/components/organisms/SessionPrep/SessionPrep';
// From its source, not TimezonePicker's re-export, which pulls the whole picker in.
import { zoneLabel } from '@/lib/utils/timezones';
import { dayLabel, formatTime } from '@/lib/utils/format';
import {
  entryFor,
  inSessionClock,
  joinOpensLabel,
  lobbyClock,
  lobbyTimes,
  minutesLeft,
  opensBeforeMin,
  providerJoin,
  providerName,
  type SessionPhase,
} from '@/lib/utils/sessionPhase';
import { refundWindowFor } from '@/lib/utils/bookings';
import { CALL_COPY, LOBBY_COPY, PREP_COPY, TROUBLE_COPY } from '@/lib/copy/session';
import { LIVE_NOW } from '@/lib/copy/sessionLive';
import { joinedTime, presenceOf } from '@/lib/utils/presence';
import { missedTone, missedWaitMin } from '@/lib/utils/sessionOutcome';
import type { BookingParty, SessionRoom } from '@/types/booking';

type LobbyProps = ComponentProps<typeof SessionLobby>;

/** Every phase this page draws; anything else is Bookings' to show. */
export type DrawnPhase = Exclude<SessionPhase, 'elsewhere'>;

export function isDrawnPhase(p: SessionPhase): p is DrawnPhase {
  return p !== 'elsewhere';
}

/**
 * Where the people show live presence ("Here now"): from Join opening to the
 * end. Not before (nobody can be in the room yet; "never before the window
 * opens"), nor once it is over, where the rings say what was recorded. The
 * page announces arrivals and departures in exactly these phases.
 */
export function showsLivePresence(p: DrawnPhase): boolean {
  return p === 'soon' || p === 'ongoing' || p === 'closed';
}

/**
 * When the EduFurther video call won't open (decision 392; Session Join.dc.html
 * `trouble`): `mine` for the viewer, `mineAgain` once they have tried again
 * TRIES_BEFORE_MEET times in this browser and it still won't, `other` for the
 * other person, `moved` once the session is on Google Meet.
 */
export type Trouble = 'none' | 'mine' | 'mineAgain' | 'other' | 'moved';

/** The viewer's own call didn't open (either try count). */
export const isMine = (t: Trouble): t is 'mine' | 'mineAgain' => t === 'mine' || t === 'mineAgain';

/** Try again presses, the call still not opening, before Google Meet comes first. */
export const TRIES_BEFORE_MEET = 2;

/**
 * Where the session stands on getting in, from the session read and the tries
 * counted on this device. Only while presence shows (Join open to the end),
 * and only what the backend flags: `entry_trouble` is null outside arrivals,
 * on another venue, or once moved.
 */
export function troubleOf(room: SessionRoom, phase: DrawnPhase, tries: number): Trouble {
  if (!showsLivePresence(phase)) return 'none';
  if (room.booking.movedToMeetAt) return 'moved';
  if (standingOf(room.me, room) === 'trouble')
    return tries >= TRIES_BEFORE_MEET ? 'mineAgain' : 'mine';
  if (standingOf(room.booking.other, room) === 'trouble') return 'other';
  return 'none';
}

/**
 * Where one person stands in the call right now, shared by the session page
 * and the call page (each words it its own way): in the room, joined by a
 * press (Google Meet), the call not opening for them, or not in it.
 */
export type Standing = 'here' | 'joined' | 'trouble' | 'away';

export function standingOf(p: BookingParty, room: SessionRoom): Standing {
  const b = room.booking;
  // Only what the backend flags (`entry_trouble` is null once moved or on
  // another venue), and never for someone the room already has.
  if (
    !b.movedToMeetAt &&
    b.provider === 'daily' &&
    p.entryTrouble === true &&
    !p.deleted &&
    !p.inRoom
  )
    return 'trouble';
  // Once moved, only a press made on Google Meet counts.
  const presence = presenceOf(p, b.provider, b.movedToMeetAt);
  return presence === 'none' ? 'away' : presence;
}

/** A Standing in words, and the ring that goes with it (PresencePerson's tones share its names). */
export type StandingLook = { words: string; tone: Standing };

const STANDING_WORDS: Record<Exclude<Standing, 'trouble' | 'away'>, string> = {
  here: CALL_COPY.panel.here,
  joined: CALL_COPY.panel.joined,
};

/**
 * The one wording of a Standing, for the lobby, the call's panel and phone
 * line, and the left screen. `away`: each page's own word for not in the
 * call. `you`: the viewer, whose trouble reads "Couldn’t get in".
 */
export function standingLook(s: Standing, away: string, you = false): StandingLook {
  const T = TROUBLE_COPY.presence;
  const words =
    s === 'trouble' ? (you ? T.mine : T.other) : s === 'away' ? away : STANDING_WORDS[s];
  return { words, tone: s };
}

/** Past the scheduled end, ruled on or not. */
export function isOver(p: SessionPhase): boolean {
  return p === 'settling' || p === 'completed' || p === 'missed';
}

/** Over and ruled on: the outcome block shows under the lobby. */
export function isSettled(p: DrawnPhase): p is 'completed' | 'missed' {
  return p === 'completed' || p === 'missed';
}

const STATUS: Record<DrawnPhase, LobbyProps['status']> = {
  upcoming: { tone: 'blue', label: 'Upcoming' },
  soon: { tone: 'blue', label: 'Starting soon' },
  ongoing: { tone: 'green', label: LIVE_NOW, live: true },
  closed: { tone: 'green', label: LIVE_NOW, live: true },
  // PROVISIONAL: the design has no state between the end and the attendance sweep.
  settling: { tone: 'neutral', label: 'Ended' },
  completed: { tone: 'neutral', label: 'Completed' },
  missed: { tone: 'red', label: 'Missed' },
};

/**
 * The call page's pill (ADR 0016): the session page's own STATUS for the same
 * phase, so both pages say the same thing at the same moment. Once the
 * scheduled end has passed, rejoining may stay open for a grace
 * (`call_grace_after_end_minutes`), and settled or not, the call page says
 * "Ended" (owner, QA D2). Null for a status this page does not draw.
 */
export function callStatus(p: SessionPhase): LobbyProps['status'] | null {
  if (!isDrawnPhase(p)) return null;
  return isOver(p) ? STATUS.settling : STATUS[p];
}

const GROUND: Record<Exclude<DrawnPhase, 'missed'>, LobbyProps['ground']> = {
  upcoming: 'white',
  soon: 'blue',
  ongoing: 'green',
  closed: 'green',
  settling: 'white',
  completed: 'green',
};

/** "1:1 call with Gbenga Ogundipe"; "Session with …" on an older row with no type. */
export function lobbyTitle(room: SessionRoom): string {
  return `${room.typeName ?? 'Session'} with ${room.booking.other.name}`;
}

/**
 * "Mon, Sep 28 · 6:00 – 6:30 pm · EduFurther video". No zone in the text: the
 * time zone switcher under it says whose clock the times are in.
 */
export function lobbyMeta(room: SessionRoom, timeZone: string): string {
  const b = room.booking;
  const venue = providerName(room.booking.provider);
  return [dayLabel(b.startsAt, timeZone), lobbyTimes(b, timeZone), venue]
    .filter(Boolean)
    .join(' · ');
}

/**
 * "Mon, Sep 28, 6:00 – 6:30 pm Lagos (WAT)": the session's time in the support
 * email, with its zone, since the page may be showing another one.
 */
export function lobbyWhen(room: SessionRoom, timeZone: string): string {
  const b = room.booking;
  return `${dayLabel(b.startsAt, timeZone)}, ${lobbyTimes(b, timeZone)} ${zoneLabel(timeZone)}`;
}

function people(
  room: SessionRoom,
  phase: DrawnPhase,
  timeZone: string,
  trouble: Trouble,
): LobbyProps['people'] {
  const { me, booking } = room;
  const other = booking.other;
  if (isSettled(phase)) {
    // Ruled on: what each person's record says (the design's completed and
    // missed rings). `pending` here is no record at all, never "didn't join".
    // The design's "Joined at 6:01 pm"; on a missed session the one who came
    // also "waited 15 min" (the row's wait, as the missed card says).
    const joinedLine = (p: BookingParty): string => {
      const at = joinedTime(p, room.booking.provider);
      if (!at) return CALL_COPY.panel.joined;
      const line = `Joined at ${formatTime(at, timeZone)}`;
      return phase === 'missed' ? `${line}, waited ${missedWaitMin(booking)} min` : line;
    };
    const settled = (p: BookingParty, name: string): LobbyProps['people'][number] =>
      p.attendance === 'attended' || p.attendance === 'leftEarly'
        ? { person: p, name, presence: joinedLine(p), tone: 'joined' }
        : p.attendance === 'noShow'
          ? { person: p, name, presence: 'Didn’t join', tone: 'absent' }
          : { person: p, name, presence: 'No record', tone: 'away' };
    // The viewer's own record is `myAttendance` (the room's `me` is the same party).
    return [
      settled({ ...me, attendance: booking.myAttendance }, 'You'),
      settled(other, other.firstName),
    ];
  }
  if (phase === 'settling') {
    // Over, but not ruled on: say what we recorded, never "didn't join". A
    // Daily press with no room sighting may still be filled in by settlement.
    const line = (p: BookingParty): LobbyProps['people'][number] => {
      const name = p === me ? 'You' : p.firstName;
      const at = joinedTime(p, room.booking.provider);
      if (at)
        return {
          person: p,
          name,
          presence: `Joined at ${formatTime(at, timeZone)}`,
          tone: 'joined',
        };
      if (p.joinedAt)
        // PROVISIONAL: ours, until design answers.
        return {
          person: p,
          name,
          presence: `Pressed Join at ${formatTime(p.joinedAt, timeZone)}`,
          tone: 'away',
        };
      return { person: p, name, presence: 'No arrival recorded', tone: 'away' };
    };
    return [line(me), line(other)];
  }
  // Live (backend #394): "Here now" while EduFurther video has them in the
  // room, back to "Not in the call yet" when they leave. Google Meet can't
  // say, so its "Joined" is the Join press. The same for the viewer. The call
  // not opening for someone is said too (decision 392), and while the
  // viewer's won't, the other person in the room is "In the call".
  const live = (p: BookingParty): LobbyProps['people'][number] => {
    const you = p === me;
    const look = standingLook(
      showsLivePresence(phase) ? standingOf(p, room) : 'away',
      LOBBY_COPY.notInCall,
      you,
    );
    const inCall = look.tone === 'here' && isMine(trouble) && !you;
    return {
      person: p,
      name: you ? 'You' : p.firstName,
      presence: inCall ? TROUBLE_COPY.presence.inCall : look.words,
      tone: look.tone,
    };
  };
  return [live(me), live(other)];
}

export type LobbyInput = {
  room: SessionRoom;
  phase: DrawnPhase;
  now: Date;
  timeZone: string;
  /**
   * Where Join and Rejoin link to: our entry route, `/sessions/{id}/enter`,
   * which sends /join (and /door when /join answers 409) on the server and
   * redirects to the call (#207, ADR 0009). `entry` only picks the label.
   */
  enterHref: string;
  /**
   * The installed iPhone app joining a Google Meet call: Join opens in the
   * same window and the route hands the call to Safari (ADR 0013).
   */
  inSafari?: boolean;
  /** A phone: EduFurther video's hint says to keep the call on screen. */
  onPhone?: boolean;
  /**
   * The address the viewer's Google Meet invite went to, named under Join so
   * they join with that Google account and skip the host's admit step.
   * Absent or empty: the plain Meet hint.
   */
  meetEmail?: string | null;
  /** Join was followed: the page drops its last Join problem. */
  onFollow?: FollowLink['onFollow'];
  /**
   * The call's tab has closed by itself twice (useJoinBounce): Join opens in
   * this tab, as "Join in this tab". The hint under it stays the same.
   */
  inThisTab?: boolean;
  /**
   * Present only while the session may still be called off. Cancel opens the
   * shared dialog: a mentor can suggest a new time in it, a mentee can move
   * the session (PRD fix 1).
   */
  onCancel?: () => void;
  /** Absolute URL of this page, for the calendar event (never the call link). */
  pageUrl: string;
  /** Getting in (troubleOf); none when left out. */
  trouble?: Trouble;
  /**
   * Move to Google Meet (decision 392): our `/sessions/{id}/meet` route.
   * `onFollow` may `preventDefault` to ask first (the other person is in
   * the EduFurther call).
   */
  move?: FollowLink;
  /** Try again was pressed while the call wasn't opening: one more try counted. */
  onTry?: () => void;
  /** Once moved: whose call didn't open, if this page saw it; null words it neutrally. */
  movedWho?: 'mine' | 'other' | null;
};

/**
 * "Joining closed at 6:15 pm, 15 minutes after the start." Said where Join is
 * gone for someone who never joined, and when the server refuses them
 * (`/problems/join-window-closed`): one sentence for one rule. Null on an
 * older row with no window.
 */
export function joiningClosedNote(b: SessionRoom['booking'], timeZone: string): string | null {
  if (!b.joinClosesAt) return null;
  return `Joining closed at ${formatTime(b.joinClosesAt, timeZone)}, ${missedWaitMin(b)} minutes after the start.`;
}

/**
 * The hint under any way into Google Meet: Join on a Meet session, Move to
 * Google Meet, and Join once moved, on both pages. The Google account the
 * invite went to when known; Safari where the installed iPhone app hands the
 * call over (ADR 0013); else the venue's own line ("Opens Google Meet in a new tab.").
 */
export function meetHint(inSafari: boolean, email?: string | null): string {
  if (email)
    return inSafari ? LOBBY_COPY.meetInSafariAccountHint(email) : LOBBY_COPY.meetAccountHint(email);
  return inSafari ? LOBBY_COPY.meetInSafariHint : providerJoin('google_meet').hint;
}

/** Everything the lobby shows, from the session, the phase and the clock. */
export function lobbyModel({
  room,
  phase,
  now,
  timeZone,
  enterHref,
  inSafari = false,
  onPhone = false,
  meetEmail,
  onFollow,
  inThisTab = false,
  onCancel,
  pageUrl,
  trouble: asked = 'none',
  move,
  onTry,
  movedWho = null,
}: LobbyInput): LobbyProps {
  const b = room.booking;
  const pv = providerJoin(room.booking.provider);
  const entry = entryFor(b, room.me.joinedAt, phase, now);
  // The viewer's own trouble needs a way in to try again with.
  const trouble = isMine(asked) && !entry ? 'none' : asked;
  const T = TROUBLE_COPY;

  let join: LobbyProps['join'];
  let note: string | undefined;
  if (phase === 'upcoming') {
    join = {
      label: joinOpensLabel(b, now),
      enabled: false,
      hint: LOBBY_COPY.joinLockedHint(opensBeforeMin(b)),
    };
  } else if (entry) {
    join = {
      // "Rejoin" only for someone who has been in. Who else is here is the
      // people's rings to say, not the hint.
      label: inThisTab ? LOBBY_COPY.joinInThisTab : entry === 'door' ? LOBBY_COPY.rejoin : pv.join,
      enabled: true,
      href: enterHref,
      onFollow,
      hint:
        b.provider === 'google_meet'
          ? meetHint(inSafari, meetEmail)
          : onPhone && b.provider === 'daily'
            ? LOBBY_COPY.dailyPhoneHint
            : pv.hint,
      ...(inSafari || inThisTab ? { sameWindow: true } : {}),
    };
  } else if (phase === 'closed' && b.joinClosesAt && !room.me.joinedAt) {
    // PROVISIONAL: undesigned. A first arrival after the window isn't let in
    // (product, 2026-10-08): it couldn't count as attending.
    note = joiningClosedNote(b, timeZone) ?? undefined;
  } else if (phase === 'closed') {
    note = 'Joining has closed for this session.';
  } else if (phase === 'settling') {
    // The sweep rules within the hour (backend reply §3).
    note = LOBBY_COPY.settlingNote;
  }

  // Decision 392 (Session Join.dc.html `trouble`, Option B): the card itself
  // says what happened, flat, no border.
  const tryLink: FollowLink = {
    href: enterHref,
    onFollow: (e) => {
      onTry?.();
      onFollow?.(e);
    },
    ...(inSafari || inThisTab ? { sameWindow: true } : {}),
  };
  const moveHint = move && meetHint(!!move.sameWindow);
  let troubleHead: LobbyProps['troubleHead'];
  let quiet: LobbyProps['quiet'];
  let clock = lobbyClock(b, phase, now);
  const started = phase !== 'upcoming' && phase !== 'soon';
  if (trouble === 'mine' && move) {
    troubleHead = T.mine;
    join = { label: T.tryAgain, enabled: true, ...tryLink };
    quiet = {
      follow: move,
      linkLabel: followLabel(move, T.move),
      lead: T.stillNot,
      caption: moveHint,
      divider: 'warning',
    };
  } else if (trouble === 'mineAgain' && move) {
    troubleHead = { title: T.mineAgain.title, body: T.mineAgain.body(b.other.firstName) };
    join = { label: followLabel(move, T.move), enabled: true, ...move, hint: moveHint };
    quiet = { follow: tryLink, linkLabel: T.tryAgain, lead: T.onceMore, divider: 'warning' };
  } else if (trouble === 'other' && move && join?.enabled) {
    quiet = {
      follow: move,
      linkLabel: followLabel(move, T.move),
      lead: `${T.card.title(b.other.firstName)}.`,
      caption: moveHint,
      divider: 'info',
    };
  } else if (trouble === 'moved') {
    // The hint is the one Google Meet's Join already has (the venue is Meet now).
    if (join?.enabled)
      join = { ...join, label: followLabel(join, providerJoin('google_meet').join) };
    // The page keeps the time once the call has moved (Session Join.dc.html
    // `trouble=moved`). Moved before the start, it is still the countdown, with
    // why under it: never "In session 00:00" before the start (QA D6).
    const why = T.moved.why(movedWho, b.other.firstName);
    clock = started
      ? inSessionClock(b, now, T.moved.sub(minutesLeft(b, now), why))
      : clock && { ...clock, sub: why };
  }
  const mine = isMine(trouble);

  return {
    ground: mine
      ? 'yellow'
      : trouble === 'other'
        ? 'blue'
        : trouble === 'moved' && started
          ? 'green'
          : phase === 'missed'
            ? missedTone(b)
            : GROUND[phase],
    status:
      trouble === 'moved' ? { tone: 'green', label: T.moved.pill, onTint: true } : STATUS[phase],
    title: lobbyTitle(room),
    meta: lobbyMeta(room, timeZone),
    // The trouble head takes the clock's place.
    clock: mine ? null : clock,
    troubleHead,
    quiet,
    people: people(room, phase, timeZone, trouble),
    join,
    note,
    // While upcoming only: none once Join opens.
    links:
      phase === 'upcoming' && onCancel
        ? [
            // One link for both roles (PRD fix 1): a mentee moves the session
            // from the same dialog, so Reschedule went.
            {
              key: 'cancel',
              icon: 'event_busy',
              label: LOBBY_COPY.cancel,
              onClick: onCancel,
              danger: true,
            },
          ]
        : [],
    calendar:
      phase === 'upcoming'
        ? {
            id: b.id,
            title: lobbyTitle(room),
            startsAt: b.startsAt,
            endsAt: b.endsAt,
            pageUrl,
            venue: providerName(room.booking.provider),
          }
        : undefined,
  };
}

/**
 * The lobby of a session the viewer's own move canceled when the new time
 * couldn't be booked (PRD fix 1). Everywhere else a canceled session is
 * Bookings' to show; here the page stays, so the notice under it can say what
 * happened and offer Book again. PROVISIONAL: undesigned, ours (grey ground,
 * a "Canceled" pill, no clock, Join or links).
 */
export function canceledLobby(room: SessionRoom, timeZone: string): LobbyProps {
  const person = (p: BookingParty, name: string): LobbyProps['people'][number] => ({
    person: p,
    name,
    presence: LOBBY_COPY.canceled,
    tone: 'away',
  });
  return {
    ground: 'grey',
    status: { tone: 'neutral', label: LOBBY_COPY.canceled },
    title: lobbyTitle(room),
    meta: lobbyMeta(room, timeZone),
    clock: null,
    people: [person(room.me, 'You'), person(room.booking.other, room.booking.other.firstName)],
    links: [],
  };
}

/** The answers card's title: "What you’ll talk about" / "What Amara wants to talk about". */
export function answersTitle(room: SessionRoom): string {
  const b = room.booking;
  return b.side === 'mentee'
    ? 'What you’ll talk about'
    : `What ${b.other.firstName} wants to talk about`;
}

/** The line under it, in first names (founder): who else sees the answers. */
export function answersSub(room: SessionRoom): string {
  const b = room.booking;
  return b.side === 'mentee'
    ? PREP_COPY.answersSub.mentee(b.other.firstName)
    : PREP_COPY.answersSub.mentor(b.other.firstName);
}

/**
 * The quick guide (Session Join.dc.html `guide`, 19 Oct copy pass): the length
 * is the session's own and the refund window the row's. A mentor whose mentee
 * answered nothing gets no "Check {First}'s response" tip: there is none.
 */
export function guideTips(room: SessionRoom, hasAnswers: boolean): GuideTip[] {
  const b = room.booking;
  const first = b.other.firstName;
  const T = PREP_COPY.tips;
  const lead: GuideTip[] =
    b.side === 'mentee'
      ? [{ icon: 'checklist', title: T.goal.title, body: T.goal.body(b.durationMin) }]
      : hasAnswers
        ? [{ icon: 'forum', title: T.response.title(first), body: T.response.body(first) }]
        : [];
  return [
    ...lead,
    { icon: 'wifi', title: T.setup.title, body: T.setup.body },
    {
      icon: 'event_repeat',
      title: T.plans.title,
      // The window is deployment configuration (backend #413), so the number
      // comes from this session's own deadline; with none, no number at all.
      body: b.refundUntil ? T.plans.body[b.side](refundWindowFor(b)) : T.plans.bodyNoWindow[b.side],
    },
  ];
}

/** What a screen reader hears when the phase moves on. The clock itself is never announced. */
export const PHASE_ANNOUNCEMENT: Partial<Record<DrawnPhase, string>> = {
  completed: 'The session is complete.',
  missed: 'This session was missed.',
  soon: 'Join is open.',
  ongoing: 'The session has started.',
  closed: 'Joining has closed.',
  settling: 'The session has ended.',
};

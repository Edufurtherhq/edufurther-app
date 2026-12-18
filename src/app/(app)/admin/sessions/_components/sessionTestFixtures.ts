import type {
  AdminSessionDetail,
  AdminSessionEvent,
  AdminSessionPerson,
  AdminSessionRow,
  PartyStay,
  SessionStatus,
  SessionStatusCounts,
} from '@/lib/api/data/adminSessions';

/** The clock every fixture is read against: Tue 15 Dec 2026, 1:00 pm in Lagos. */
export const NOW = new Date('2026-12-15T12:00:00Z');
export const ZONE = 'Africa/Lagos';

export const person = (p: Partial<AdminSessionPerson> = {}): AdminSessionPerson => ({
  id: 'user-x',
  name: 'X',
  firstName: 'X',
  initials: 'X',
  cover: 'sky',
  photoUrl: null,
  email: 'x@example.com',
  attendance: 'pending',
  ...p,
});

export const amara = (p: Partial<AdminSessionPerson> = {}) =>
  person({
    id: 'user-amara',
    name: 'Amara Okafor',
    firstName: 'Amara',
    initials: 'AO',
    cover: 'sky',
    email: 'amara@example.com',
    ...p,
  });

export const tunde = (p: Partial<AdminSessionPerson> = {}) =>
  person({
    id: 'user-tunde',
    name: 'Tunde Bakare',
    firstName: 'Tunde',
    initials: 'TB',
    cover: 'mint',
    email: 'tunde@example.com',
    ...p,
  });

/** A session row: every field set, the given ones on top. */
export const sessionRow = (p: Partial<AdminSessionRow> = {}): AdminSessionRow => ({
  id: '3f2a9b1c-5d4e-4f60-8a7b-1c2d3e4f5a6b',
  typeName: 'School shortlist review',
  mentee: amara(),
  mentor: tunde(),
  startsAt: '2026-12-15T15:00:00Z',
  endsAt: '2026-12-15T15:45:00Z',
  mentorZone: ZONE,
  status: 'confirmed',
  requestedAt: '2026-12-10T08:12:00Z',
  respondBy: null,
  cancelledBy: null,
  ...p,
});

export const stay = (p: Partial<PartyStay> = {}): PartyStay => ({
  firstJoinAt: null,
  inRoomAt: null,
  leftAt: null,
  minutesInRoom: null,
  attendance: 'pending',
  missedReason: null,
  ...p,
});

export const event = (
  p: Partial<AdminSessionEvent> & Pick<AdminSessionEvent, 'kind' | 'actor' | 'at'>,
): AdminSessionEvent => ({
  reasonCode: null,
  reasonText: null,
  fromStartsAt: null,
  toStartsAt: null,
  minutesInRoom: null,
  ...p,
});

export const detail = (p: Partial<AdminSessionDetail> = {}): AdminSessionDetail => ({
  ...sessionRow(),
  topic: 'Choosing between three UK schools',
  bookingMessage: null,
  measuredMinutes: null,
  parties: { mentee: stay(), mentor: stay() },
  events: [],
  ...p,
});

/**
 * A no-show: the mentee joined, the mentor never did, after the mentor moved
 * it once, then gave a reason the next day. Mentor in London, so the drawer
 * shows their own time.
 */
export const noShowDetail = (): AdminSessionDetail =>
  detail({
    id: '7b1e2d3c-4a5b-4c6d-9e8f-0a1b2c3d4e5f',
    status: 'noShow',
    mentorZone: 'Europe/London',
    requestedAt: '2026-12-10T08:12:00Z',
    mentee: amara({ attendance: 'attended' }),
    mentor: tunde({ attendance: 'noShow' }),
    parties: {
      mentee: stay({
        firstJoinAt: '2026-12-15T15:01:00Z',
        inRoomAt: '2026-12-15T15:01:00Z',
        leftAt: '2026-12-15T15:14:00Z',
        minutesInRoom: 13,
        attendance: 'attended',
      }),
      mentor: stay({
        attendance: 'noShow',
        missedReason: {
          text: 'My power went out and my phone died.',
          sentAt: '2026-12-16T09:00:00Z',
        },
      }),
    },
    events: [
      event({ kind: 'requested', actor: 'mentee', at: '2026-12-10T08:12:00Z' }),
      event({ kind: 'accepted', actor: 'mentor', at: '2026-12-10T13:40:00Z' }),
      event({
        kind: 'moved',
        actor: 'mentor',
        at: '2026-12-12T10:00:00Z',
        reasonCode: 'scheduling_conflict',
        fromStartsAt: '2026-12-14T15:00:00Z',
        toStartsAt: '2026-12-15T15:00:00Z',
        previousSessionId: null,
        nextSessionId: null,
      }),
      event({ kind: 'joined', actor: 'mentee', at: '2026-12-15T15:01:00Z', minutesInRoom: 13 }),
      event({
        kind: 'settled_no_show',
        actor: 'system',
        at: '2026-12-15T16:15:00Z',
        reasonCode: 'mentor_no_show',
      }),
      event({
        kind: 'missed_reason_given',
        actor: 'mentor',
        at: '2026-12-16T09:00:00Z',
        reasonText: 'My power went out and my phone died.',
      }),
    ],
  });

export const completedDetail = (): AdminSessionDetail =>
  detail({
    id: '9c8d7e6f-5a4b-4c3d-8e2f-1a0b9c8d7e6f',
    status: 'completed',
    measuredMinutes: 41,
    mentee: amara({ attendance: 'attended' }),
    mentor: tunde({ attendance: 'attended' }),
    parties: {
      mentee: stay({
        firstJoinAt: '2026-12-15T15:00:00Z',
        minutesInRoom: 44,
        attendance: 'attended',
      }),
      mentor: stay({
        firstJoinAt: '2026-12-15T15:02:00Z',
        minutesInRoom: 41,
        attendance: 'attended',
      }),
    },
    events: [
      event({ kind: 'confirmed', actor: 'system', at: '2026-12-10T08:12:00Z' }),
      event({ kind: 'joined', actor: 'mentee', at: '2026-12-15T15:00:00Z' }),
      event({ kind: 'joined', actor: 'mentor', at: '2026-12-15T15:02:00Z' }),
      event({ kind: 'settled_completed', actor: 'system', at: '2026-12-15T16:00:00Z' }),
    ],
  });

export const awaitingDetail = (): AdminSessionDetail =>
  detail({
    id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    status: 'pending',
    requestedAt: '2026-12-15T01:20:00Z',
    respondBy: '2026-12-15T13:20:00Z',
    startsAt: '2026-12-18T15:00:00Z',
    endsAt: '2026-12-18T15:45:00Z',
    bookingMessage: 'I have offers from two schools and need help choosing.',
    events: [event({ kind: 'requested', actor: 'mentee', at: '2026-12-15T01:20:00Z' })],
  });

/** One row per status, in tile order, for the table's stories and tests. */
export const rowsByStatus = (): AdminSessionRow[] => {
  const s = (status: SessionStatus, n: number, p: Partial<AdminSessionRow> = {}) =>
    sessionRow({ id: `${n}0000000-aaaa-4bbb-8ccc-000000000000`, status, ...p });
  return [
    s('pending', 1, {
      requestedAt: '2026-12-15T01:20:00Z',
      respondBy: '2026-12-15T13:20:00Z',
    }),
    s('confirmed', 2, { startsAt: '2026-12-17T15:00:00Z', endsAt: '2026-12-17T15:45:00Z' }),
    s('completed', 3, {
      startsAt: '2026-12-14T15:00:00Z',
      endsAt: '2026-12-14T15:45:00Z',
      mentee: amara({ attendance: 'leftEarly' }),
      mentor: tunde({ attendance: 'attended' }),
    }),
    s('noShow', 4, {
      startsAt: '2026-12-13T15:00:00Z',
      endsAt: '2026-12-13T15:45:00Z',
      mentee: amara({ attendance: 'attended' }),
      mentor: tunde({ attendance: 'noShow' }),
    }),
    s('expired', 5),
    s('cancelled', 6, { cancelledBy: 'mentor', typeName: null }),
    s('declined', 7),
    s('withdrawn', 8, {
      mentee: amara({ name: 'Oluwaseyifunmi Adebayo-Williamson Chukwuemeka' }),
    }),
  ];
};

export const counts: SessionStatusCounts = {
  pending: 3,
  confirmed: 12,
  completed: 140,
  noShow: 9,
  expired: 21,
  cancelled: 17,
  declined: 6,
  withdrawn: 4,
};

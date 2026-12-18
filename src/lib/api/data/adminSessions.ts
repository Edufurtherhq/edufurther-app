/**
 * Admin Sessions (the session tracker): the view models its components draw.
 * DRAFT: the backend has proposed the contract but it is not agreed, so these
 * are types only. The hooks and the wire mapping land with the page (PR 2),
 * through the members' own mappers (`toBookingStatus`, `toAttendance` in
 * ./bookings), so a status reads the same on every screen.
 */
import type { components } from '@/lib/api/generated/schema';
import type { BookingParty, BookingStatus } from '@/types/booking';
import type { AdminPerson } from './adminMentors';

/** Ours, not the wire's: `pending` is pending_mentor_approval, `noShow` is no_show. */
export type SessionStatus = BookingStatus;
export type AttendanceStatus = BookingParty['attendance'];
export type SessionReasonCode = components['schemas']['SessionReasonCode'];

/** A party to the session, drawn as every admin page draws a person. */
export type AdminSessionPerson = AdminPerson & {
  email: string;
  attendance: AttendanceStatus;
};

export type SessionActor = 'mentee' | 'mentor' | 'admin' | 'system';

/** One row of the tracker. Instants are ISO; the page formats them in the admin's zone. */
export type AdminSessionRow = {
  id: string;
  /** Null when the mentor has deleted the session type. */
  typeName: string | null;
  mentee: AdminSessionPerson;
  mentor: AdminSessionPerson;
  startsAt: string;
  endsAt: string;
  mentorZone: string | null;
  status: SessionStatus;
  requestedAt: string;
  respondBy: string | null;
  /** Who called a cancelled session off; null when unknown. */
  cancelledBy?: SessionActor | null;
};

export type AdminSessionEventKind =
  | 'requested'
  | 'accepted'
  | 'confirmed'
  | 'declined'
  | 'moved'
  | 'cancelled'
  | 'withdrawn'
  | 'expired'
  | 'joined'
  | 'settled_completed'
  | 'settled_no_show'
  | 'missed_reason_given';

export type AdminSessionEvent = {
  kind: AdminSessionEventKind;
  actor: SessionActor;
  at: string;
  reasonCode: SessionReasonCode | null;
  reasonText: string | null;
  fromStartsAt: string | null;
  toStartsAt: string | null;
  /** A move links the sessions either side of it. */
  previousSessionId?: string | null;
  nextSessionId?: string | null;
};

/**
 * How one party used the room. Minutes are null for Meet or a custom link.
 * Their attendance is on the person (`mentee` / `mentor`), the one source.
 */
export type PartyStay = {
  firstJoinAt: string | null;
  inRoomAt: string | null;
  leftAt: string | null;
  minutesInRoom: number | null;
  missedReason: { text: string; sentAt: string } | null;
};

export type AdminSessionDetail = AdminSessionRow & {
  topic: string | null;
  bookingMessage: string | null;
  /** Both parties in the room together; null when not measured. */
  measuredMinutes: number | null;
  parties: { mentee: PartyStay; mentor: PartyStay };
  events: AdminSessionEvent[];
};

export type SessionStatusCounts = Record<SessionStatus, number>;

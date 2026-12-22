import type {
  AdminSessionDetail,
  AdminSessionEvent,
  SessionActor,
} from '@/lib/api/data/adminSessions';
import { ACTOR_WORDS, SESSION_DRAWER as D, SESSION_EVENTS as E } from '@/lib/copy/adminSessions';
import { missedReasonLabel } from '@/lib/copy/session';
import { dayLabel, formatTime, formatDuration, minutesBetween } from '@/lib/utils/format';
import { reasonReadsForAdmin } from '@/lib/utils/reasons';
import { whenText } from './sessionLines';

type Party = 'mentee' | 'mentor';

/** A card in one party's lane: an event, or the dashed "Didn’t press Join". */
export type LaneCard =
  | { kind: 'event'; event: AdminSessionEvent['kind']; title: string; line: string | null }
  | { kind: 'noJoin'; title: string };

/** The centre column's time; null on a row that only holds a placeholder. */
export type LaneTime = { day: string; time: string } | null;

export type LaneRow =
  | {
      kind: 'lanes';
      key: string;
      time: LaneTime;
      mentee?: LaneCard;
      mentor?: LaneCard;
      /** The row as one line for a screen reader: actor, event, time, detail. */
      label: string;
    }
  | {
      kind: 'pill';
      event: AdminSessionEvent['kind'];
      key: string;
      time: LaneTime;
      title: string;
      line: string | null;
      tone: 'danger' | 'success' | 'neutral';
      label: string;
    };

/** Kinds a party does in their own lane; anything else, or any admin or system event, is a pill. */
const LANE_KINDS = new Set<AdminSessionEvent['kind']>([
  'requested',
  'accepted',
  'declined',
  'moved',
  'cancelled',
  'withdrawn',
  'joined',
  // A party moves the session to Google Meet from the join page (decision 392).
  'moved_to_meet',
  'missed_reason_given',
]);

/** A typed reason is quoted; a picked one reads in its own words. */
const reasonLine = (e: AdminSessionEvent) =>
  e.reasonText ? E.quoted(e.reasonText) : reasonReadsForAdmin(e.reasonCode);

function eventLine(
  e: AdminSessionEvent,
  d: AdminSessionDetail,
  zone: string,
  requestedAt: string,
  firstJoin: boolean,
): string | null {
  switch (e.kind) {
    case 'requested':
      return d.bookingMessage ? E.quoted(d.bookingMessage) : null;
    case 'accepted':
      return E.afterRequest(formatDuration(minutesBetween(requestedAt, e.at) * 60));
    case 'moved':
      return (
        [e.fromStartsAt && E.from(whenText(e.fromStartsAt, zone)), reasonLine(e)]
          .filter(Boolean)
          .join('. ') || null
      );
    case 'joined': {
      // The party's whole stay, once: on their first Join. None for Meet or a custom link.
      if (!isParty(e.actor) || !firstJoin) return null;
      const p = d[e.actor];
      if (p.minutesInRoom != null) return E.stayed(formatDuration(p.minutesInRoom * 60));
      return p.inRoom ? E.inRoomNow : null;
    }
    case 'missed_reason_given': {
      // The code in the form's words, then their note; the party's own copy if the event has neither.
      const sent = isParty(e.actor) ? d[e.actor].missedReason : null;
      const code = e.reasonCode ?? sent?.code;
      const note = e.reasonText ?? sent?.note;
      return (
        [code && missedReasonLabel(code), note && E.quoted(note)].filter(Boolean).join('. ') || null
      );
    }
    case 'confirmed':
    case 'settled_completed':
    case 'settled_no_show':
      return null;
    default:
      return reasonLine(e);
  }
}

const isParty = (a: SessionActor | null): a is Party => a === 'mentee' || a === 'mentor';

const pillTone = (k: AdminSessionEvent['kind']) =>
  k === 'settled_no_show' ? 'danger' : k === 'settled_completed' ? 'success' : 'neutral';

/**
 * The drawer's timeline: events in time order, each in its party's lane, with
 * admin and system events as centred pills. A party marked no-show who never
 * pressed Join gets a dashed "Didn’t press Join" on the row of the other
 * party's Join, or just before the settle pill when neither joined.
 */
export function laneRows(d: AdminSessionDetail, zone: string): LaneRow[] {
  // Same instant: keep the order the server sent.
  const events = d.events
    .map((e, i) => ({ e, i }))
    .sort((a, b) => Date.parse(a.e.at) - Date.parse(b.e.at) || a.i - b.i)
    .map(({ e }) => e);
  const requestedAt = events.find((e) => e.kind === 'requested')?.at ?? d.requestedAt;
  const joinedOnce = new Set<Party>();
  const rows: LaneRow[] = events.map((e, i) => {
    const time = { day: dayLabel(e.at, zone), time: formatTime(e.at, zone) };
    const first = e.kind === 'joined' && isParty(e.actor) && !joinedOnce.has(e.actor);
    if (first && isParty(e.actor)) joinedOnce.add(e.actor);
    const title = E[e.kind];
    const line = eventLine(e, d, zone, requestedAt, first);
    const label = D.item([
      e.actor && ACTOR_WORDS[e.actor],
      title,
      `${time.day}, ${time.time}`,
      line,
    ]);
    const key = `${i}-${e.kind}`;
    if (isParty(e.actor) && LANE_KINDS.has(e.kind))
      return {
        kind: 'lanes',
        key,
        time,
        [e.actor]: { kind: 'event', event: e.kind, title, line },
        label,
      };
    return { kind: 'pill', event: e.kind, key, time, title, line, tone: pillTone(e.kind), label };
  });

  const noJoin: LaneCard = { kind: 'noJoin', title: E.noJoin };
  const noJoinLabel = (p: Party) => D.item([ACTOR_WORDS[p], E.noJoin]);
  const absent = (['mentee', 'mentor'] as const).filter(
    (p) => d[p].attendance === 'noShow' && d[p].joinedAt === null,
  );
  const leftOver: Party[] = [];
  for (const p of absent) {
    const other: Party = p === 'mentee' ? 'mentor' : 'mentee';
    const at = rows.findIndex(
      (r) => r.kind === 'lanes' && r[other]?.kind === 'event' && r[other].event === 'joined',
    );
    const row = rows[at];
    if (row?.kind === 'lanes' && !row[p]) {
      rows[at] = { ...row, [p]: noJoin, label: `${row.label}. ${noJoinLabel(p)}` };
    } else leftOver.push(p);
  }
  if (leftOver.length) {
    const settle = rows.findIndex((r) => r.kind === 'pill' && r.event.startsWith('settled_'));
    const placeholder: LaneRow = {
      kind: 'lanes',
      key: 'no-join',
      time: null,
      ...Object.fromEntries(leftOver.map((p) => [p, noJoin])),
      label: leftOver.map(noJoinLabel).join('. '),
    };
    rows.splice(settle < 0 ? rows.length : settle, 0, placeholder);
  }
  return rows;
}

import type { AdminSessionRow } from '@/lib/api/data/adminSessions';
import {
  SESSION_STATUSES,
  lastCell,
  lastHead,
  sessionTitle,
  shortId,
  statusTag,
  whenText,
  whoCame,
} from './sessionLines';
import { NOW, ZONE, amara, sessionRow, tunde } from './sessionTestFixtures';

describe('status tags', () => {
  it('labels and tones every status, in tile order', () => {
    expect(
      SESSION_STATUSES.map(
        (s) => statusTag(sessionRow({ status: s, respondBy: '2026-12-20T00:00:00Z' }), NOW).text,
      ),
    ).toEqual([
      'Awaiting approval',
      'Upcoming',
      'Completed',
      'No-show',
      'Expired',
      'Canceled',
      'Declined',
      'Withdrawn',
    ]);
    expect(
      SESSION_STATUSES.map(
        (s) => statusTag(sessionRow({ status: s, respondBy: '2026-12-20T00:00:00Z' }), NOW).tone,
      ),
    ).toEqual([
      'warning',
      'progress',
      'success',
      'danger',
      'warning',
      'warning',
      'danger',
      'warning',
    ]);
  });
});

describe('small lines', () => {
  it('short id is the first 8 characters', () => {
    expect(shortId('3f2a9b1c-5d4e-4f60-8a7b-1c2d3e4f5a6b')).toBe('3f2a9b1c');
  });

  it('a removed session type has its own words', () => {
    expect(sessionTitle({ typeName: null })).toEqual({
      text: 'Session type removed',
      removed: true,
    });
    expect(sessionTitle({ typeName: 'Essay review' }).removed).toBe(false);
  });

  it('when reads in the admin’s zone', () => {
    expect(whenText('2026-12-15T15:00:00Z', ZONE)).toBe('Tue, Dec 15, 4:00 pm');
  });

  it('a request past its respond-by reads Expired, and its last cell follows', () => {
    const lapsed = sessionRow({
      status: 'pending',
      requestedAt: '2026-12-14T00:00:00Z',
      respondBy: '2026-12-15T11:00:00Z',
    });
    expect(statusTag(lapsed, NOW)).toEqual({ text: 'Expired', tone: 'warning' });
    expect(lastCell(lapsed, NOW, ZONE).text).toBe('Never booked');
  });
});

describe('the last column', () => {
  it('its header follows the status filter', () => {
    expect(lastHead(null)).toBe('Details');
    expect(lastHead('pending')).toBe('Waiting');
    expect(lastHead('confirmed')).toBe('Starts');
    expect(lastHead('completed')).toBe('Who came');
    expect(lastHead('noShow')).toBe('Who came');
  });

  it('awaiting approval: time since the request, amber within 2 h of respond-by', () => {
    const row = sessionRow({
      status: 'pending',
      requestedAt: '2026-12-15T01:20:00Z',
      respondBy: '2026-12-15T13:20:00Z',
    });
    expect(lastCell(row, NOW, ZONE)).toEqual({ text: '10.7 h', tone: 'warning' });
    expect(lastCell({ ...row, respondBy: '2026-12-15T18:00:00Z' }, NOW, ZONE).tone).toBeNull();
    expect(lastCell({ ...row, respondBy: null }, NOW, ZONE).tone).toBeNull();
  });

  it('a migrated request (no respond-by) is amber once its start is within 2 h', () => {
    const row = sessionRow({
      status: 'pending',
      requestedAt: '2026-12-15T01:20:00Z',
      respondBy: null,
      startsAt: '2026-12-15T13:30:00Z',
      endsAt: '2026-12-15T14:15:00Z',
    });
    expect(lastCell(row, NOW, ZONE)).toEqual({ text: '10.7 h', tone: 'warning' });
  });

  it('upcoming: the members’ own countdown', () => {
    const at = (startsAt: string, endsAt = '2027-01-01T00:00:00Z') =>
      lastCell(sessionRow({ status: 'confirmed', startsAt, endsAt }), NOW, ZONE).text;
    expect(at('2026-12-17T13:00:00Z')).toBe('In 2 days');
    expect(at('2026-12-16T13:00:00Z')).toBe('Tomorrow');
    expect(at('2026-12-15T15:00:00Z')).toBe('Starts in 3 h');
    expect(at('2026-12-15T12:25:00Z')).toBe('Starts in 25 min');
    expect(at('2026-12-15T11:30:00Z')).toBe('Live now');
    expect(at('2026-12-15T10:00:00Z', '2026-12-15T10:45:00Z')).toBe('Ended, not settled');
  });

  it('who came, from both attendances', () => {
    const w = (a: Parameters<typeof amara>[0], b: Parameters<typeof tunde>[0]) =>
      whoCame(amara(a), tunde(b)).text;
    expect(w({ attendance: 'attended' }, { attendance: 'attended' })).toBe('Both came');
    expect(w({ attendance: 'leftEarly' }, { attendance: 'attended' })).toBe('Mentee left early');
    expect(w({ attendance: 'attended' }, { attendance: 'leftEarly' })).toBe('Mentor left early');
    expect(w({ attendance: 'attended' }, { attendance: 'noShow' })).toBe('Mentor missed');
    expect(w({ attendance: 'noShow' }, { attendance: 'attended' })).toBe('Mentee missed');
    expect(w({ attendance: 'noShow' }, { attendance: 'noShow' })).toBe('Both missed');
    expect(w({ attendance: 'pending' }, { attendance: 'pending' })).toBe('Not recorded');
    expect(whoCame(amara({ attendance: 'noShow' }), tunde()).tone).toBe('danger');
    expect(w({ attendance: 'leftEarly' }, { attendance: 'leftEarly' })).toBe('Both left early');
    expect(w({ attendance: 'leftEarly' }, { attendance: 'noShow' })).toBe('Mentor missed');
    expect(w({ attendance: 'noShow' }, { attendance: 'leftEarly' })).toBe('Mentee missed');
  });

  it('never booked and canceled', () => {
    for (const status of ['expired', 'declined', 'withdrawn'] as const)
      expect(lastCell(sessionRow({ status }), NOW, ZONE).text).toBe('Never booked');
    const off = (cancelledBy: AdminSessionRow['cancelledBy']) =>
      lastCell(sessionRow({ status: 'cancelled', cancelledBy }), NOW, ZONE).text;
    expect(off('mentee')).toBe('Canceled by mentee');
    expect(off('mentor')).toBe('Canceled by mentor');
    expect(off('admin')).toBe('Canceled by admin');
    expect(off('system')).toBe('Canceled');
    expect(off(null)).toBe('Canceled');
  });
});

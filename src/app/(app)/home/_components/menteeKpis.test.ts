import type { MenteeStats } from '@/lib/api/data/menteeHome';
import { MISSED_HREF, returningKpis } from './menteeKpis';

const stats = (over: Partial<MenteeStats> = {}): MenteeStats => ({
  sessionsHeld: 12,
  mentorsMet: 8,
  minutesOfGuidance: 540,
  missedSessions: 0,
  missedWindowDays: 90,
  thisMonth: null,
  sessionsAttended: null,
  ...over,
});

describe('returningKpis', () => {
  it('shows time in minutes, as on Mentor Home (owner, 2026-12-10)', () => {
    const k = returningKpis(stats());
    expect(k[2]).toMatchObject({ key: 'time', label: 'Mentoring time', value: '540', unit: 'min' });
    expect(k[2]!.info).toContain('≈ 9 hours in total');
  });

  it('no calendar month from the backend: no trend line, never "No change"', () => {
    const k = returningKpis(stats({ thisMonth: null }));
    expect(k[0]!.trend).toBeUndefined();
    expect(k[2]!.trend).toBeUndefined();
  });

  it('mentors met has no trend: the screen adds "View mentors" in its place', () => {
    const mentors = returningKpis(stats())[1]!;
    expect(mentors).toMatchObject({ label: 'Mentors met', value: '8' });
    expect(mentors.trend).toBeUndefined();
  });

  it('every tile carries its design hint', () => {
    expect(returningKpis(stats()).map((k) => k.info)).toEqual([
      'Sessions you and your mentor both joined',
      'Mentors you’ve completed at least one session with',
      'Total length of your completed sessions. ≈ 9 hours in total, shown in minutes for precision',
      'Sessions your mentor joined and you didn’t, in the last 90 days.',
    ]);
  });

  it('reads "+N this month" when the backend sends the calendar month', () => {
    const k = returningKpis(stats({ thisMonth: { sessions: 2, minutes: 90 } }));
    expect(k[0]!.trend?.text).toBe('+2 this month');
    expect(k[2]!.trend?.text).toBe('+90 min this month');
    // A quiet month shows no trend, never "+0".
    const quiet = returningKpis(stats({ thisMonth: { sessions: 0, minutes: 0 } }));
    expect(quiet[0]!.trend).toBeUndefined();
    expect(quiet[2]!.trend).toBeUndefined();
  });

  it('zero missed reads "None in 90 days" with the check, no "of N" unit and no link', () => {
    const missed = returningKpis(stats({ missedSessions: 0 }))[3]!;
    expect(missed).toMatchObject({ label: 'Missed sessions', value: '0' });
    expect(missed.trend).toMatchObject({
      text: 'None in 90 days',
      icon: 'check_circle',
      tone: 'positive',
    });
    expect(missed.unit).toBeUndefined();
    expect(missed.link).toBeUndefined();
  });

  it('one missed is amber, two or more red, each with "View missed" to Bookings History', () => {
    const one = returningKpis(stats({ missedSessions: 1 }))[3]!;
    expect(one).toMatchObject({ label: 'Missed · 90 days', value: '1', valueTone: 'warning' });
    expect(one.link).toEqual({ label: 'View missed', href: MISSED_HREF });
    expect(one.trend).toBeUndefined();
    expect(MISSED_HREF).toBe('/bookings?tab=history&filter=missed');
    const two = returningKpis(stats({ missedSessions: 2 }))[3]!;
    expect(two.valueTone).toBe('danger');
    // No pause wording until #444 is decided.
    expect(two.info).not.toMatch(/paus/i);
  });

  it('a null figure stays null ("No data yet"), with no activity trend over it', () => {
    // The month still has activity, but with the all-time value unknown a
    // trend beneath "No data yet" would contradict the card.
    const k = returningKpis(
      stats({
        sessionsHeld: null,
        minutesOfGuidance: null,
        missedSessions: null,
        thisMonth: { sessions: 2, minutes: 90 },
      }),
    );
    expect(k[0]!.value).toBeNull();
    expect(k[0]!.trend).toBeUndefined();
    expect(k[2]!.value).toBeNull();
    expect(k[2]!.trend).toBeUndefined();
    expect(k[3]!.value).toBeNull();
  });
});

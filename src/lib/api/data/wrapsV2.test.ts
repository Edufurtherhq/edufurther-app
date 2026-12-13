import { goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';
import { activeLetterV2, lightLetterV2 } from '@/lib/api/mock/wrapsV2';
import { toWrapLetter } from './wraps';

describe('toWrapLetter, contract v2', () => {
  it('an old (v1) letter keeps today’s behaviour: no rules, its content archetype and stamps', () => {
    const l = toWrapLetter(goodnessLetter());
    expect(l.rules).toBeNull();
    expect(l.tier).toBeNull();
    expect(l.reviews).toEqual([]);
    expect(l.content.archetype).toMatchObject({ key: null, name: 'The Anchor' });
    expect(l.content.stamps.map((s) => [s.slot, s.key, s.category])).toEqual([
      [1, null, null],
      [2, null, null],
      [3, null, null],
    ]);
    expect(l.figures).toMatchObject({
      firstSessionDate: null,
      sessionDates: [],
      topicOptions: null,
      noShowSessions: null,
    });
    // Undefined, not null: the topics scene ranks the v1 percentages.
    expect('topTopic' in l.figures).toBe(false);
    expect(toWrapLetter(muhammadLetter()).scenes).toContain('momentum');
  });

  it('maps every v2 field', () => {
    const l = toWrapLetter(activeLetterV2());
    expect(l.tier).toBe('active');
    expect(l.rules).toEqual({
      minutesGuess: true,
      dayGuess: true,
      monthView: 'bars',
      menteesView: 'icons',
      showAllTimeMentees: true,
      showAllTimeSessions: true,
      travel: { route: 'round_trip', count: 3, almost: true },
    });
    expect(l.content.archetype).toMatchObject({ key: 'anchor', icon: 'anchor' });
    expect(l.content.stamps.map((s) => [s.key, s.category, s.icon])).toEqual([
      ['founding_mentor', 'joining', 'foundation'],
      ['first_light', 'activity', 'wb_twilight'],
      ['midweek_mvp', 'day', 'star'],
    ]);
    expect(l.figures.topTopic).toEqual({
      key: 'document-preparation',
      displayName: 'Document preparation',
      sessions: 15,
    });
    expect(l.figures.topicOptions?.map((o) => o.key)).toHaveLength(5);
    expect(l.figures.topicOptions?.[3]).toEqual({
      key: 'school-program-selection',
      displayName: 'School and program selection',
    });
    expect(l.figures.noShowSessions).toBe(2);
    expect(l.figures.sessionDates).toHaveLength(l.figures.sessions);
    expect(l.figures.topPct).toBeNull();
    expect(l.scenes).toEqual(expect.arrayContaining(['returning', 'reviews', 'stamps']));
    expect(l.reviews[0]).toEqual({
      id: 'rv-adaeze-1',
      text: expect.any(String),
      stars: 5,
      writtenOn: '2026-11-28',
      menteeFirstName: 'Kemi',
    });
    // A deleted account, or one with no first name: no name.
    expect(l.reviews[1]!.menteeFirstName).toBeNull();
  });

  it('a null archetype leaves the scene out, even when the list still has it', () => {
    const w = lightLetterV2();
    w.content.archetype = null;
    const l = toWrapLetter(w);
    expect(l.content.archetype).toBeNull();
    expect(l.scenes).not.toContain('archetype');
  });

  it('a review carries only mentee_first_name as its name, never another field the payload sends', () => {
    const w = activeLetterV2();
    w.reviews = [
      { ...w.reviews![0]!, mentee_first_name: undefined, first_name: 'Blessing' } as never,
    ];
    const r = toWrapLetter(w).reviews[0]!;
    expect(Object.keys(r)).toEqual(['id', 'text', 'stars', 'writtenOn', 'menteeFirstName']);
    // Absent (the server not yet sending it): no name.
    expect(r.menteeFirstName).toBeNull();
  });

  it('a light year with no share (share_pct null) leaves the share scene out', () => {
    const w = activeLetterV2();
    w.figures.share_pct = null;
    expect(toWrapLetter(w).scenes).not.toContain('share');
    expect(toWrapLetter(activeLetterV2()).scenes).toContain('share');
  });

  it('keeps at most three reviews', () => {
    const w = activeLetterV2();
    w.reviews = [...w.reviews!, ...w.reviews!];
    expect(toWrapLetter(w).reviews).toHaveLength(3);
  });

  it('a review without an id (sent before ids land) maps it to null', () => {
    const w = activeLetterV2();
    w.reviews = w.reviews!.map(({ id: _id, ...r }) => r);
    expect(toWrapLetter(w).reviews.map((r) => r.id)).toEqual([null, null, null]);
  });

  it('options come as objects; a bare key still reads, and one the table lacks still shows', () => {
    const w = lightLetterV2();
    w.figures.topic_options = [
      { key: 'x', display_name: 'X topic' },
      'test-preparation',
      'visa-interview_prep',
    ];
    expect(toWrapLetter(w).figures.topicOptions).toEqual([
      { key: 'x', displayName: 'X topic' },
      { key: 'test-preparation', displayName: 'Test preparation' },
      { key: 'visa-interview_prep', displayName: 'Visa interview prep' },
    ]);
  });

  it('a v2 letter with a null top topic says so (null), not v1 (undefined)', () => {
    const w = lightLetterV2();
    w.figures.top_topic = null;
    expect(toWrapLetter(w).figures.topTopic).toBeNull();
  });
});

import { goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';
import { activeLetterV2, lightLetterV2 } from '@/lib/api/mock/wrapsV2';
import { toWrapLetter } from './wraps';

describe('toWrapLetter, contract v2', () => {
  it('the design letters carry every v2 field the spec requires', () => {
    const l = toWrapLetter(goodnessLetter());
    expect(l.tier).toBe('active');
    expect(l.rules).not.toBeNull();
    expect(l.content.archetype).toMatchObject({ key: 'anchor', name: 'The Anchor' });
    expect(l.content.stamps.map((s) => [s.slot, s.category])).toEqual([
      [1, 'joining'],
      [2, 'activity'],
      [3, 'day'],
    ]);
    expect(l.content.bodyMaxWords).toBe(160);
    expect(l.figures.sessionDates).toHaveLength(l.figures.sessions);
    expect(toWrapLetter(muhammadLetter()).tier).toBe('light');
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
    w.reviews = [{ ...w.reviews[0]!, mentee_first_name: null, first_name: 'Blessing' } as never];
    const r = toWrapLetter(w).reviews[0]!;
    expect(Object.keys(r)).toEqual(['id', 'text', 'stars', 'writtenOn', 'menteeFirstName']);
    // Null (an account gone or with no first name): no name.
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
    w.reviews = [...w.reviews, ...w.reviews];
    expect(toWrapLetter(w).reviews).toHaveLength(3);
  });

  it('a review written before stars existed keeps null stars, never 0', () => {
    const w = activeLetterV2();
    w.reviews = [{ ...w.reviews[0]!, stars: null }];
    expect(toWrapLetter(w).reviews[0]!.stars).toBeNull();
  });

  it('topic options map as objects; absent (defaulted on the server) reads as none', () => {
    const w = lightLetterV2();
    w.figures.topic_options = [{ key: 'x', display_name: 'X topic' }];
    expect(toWrapLetter(w).figures.topicOptions).toEqual([{ key: 'x', displayName: 'X topic' }]);
    delete w.figures.topic_options;
    expect(toWrapLetter(w).figures.topicOptions).toBeNull();
  });

  it('a letter with no top topic says so (null)', () => {
    const w = lightLetterV2();
    w.figures.top_topic = null;
    expect(toWrapLetter(w).figures.topTopic).toBeNull();
  });
});

import { goodness, muhammad } from '../sceneTestKit';
import { MEMBER_SINCE_TURN, memberSinceFrame, selectMemberSince } from './memberSinceFrame';

describe('selectMemberSince', () => {
  it('names the day they joined and carries the all-time figures and stamp 1', () => {
    const v = selectMemberSince(goodness());
    expect(v.since).toEqual({ weekday: 'Friday', monthYear: 'September 2024' });
    expect(v.allTime).toEqual({ months: 27, mentees: 50, sessions: 96 });
    expect(v.stamp).toMatchObject({ slot: 1, of: 3, name: 'Founding mentor', sub: 'Est. 2024' });
  });

  it('reads V3 the same way (Tuesday, March 2025)', () => {
    const v = selectMemberSince(muhammad());
    expect(v.since).toEqual({ weekday: 'Tuesday', monthYear: 'March 2025' });
    expect(v.stamp?.name).toBe('Trailblazer');
  });

  it('a date that does not parse drops the headline, not the scene', () => {
    const l = goodness();
    const v = selectMemberSince({ ...l, mentor: { ...l.mentor, memberSince: 'soon' } });
    expect(v.since).toBeNull();
  });
});

describe('memberSinceFrame', () => {
  it('starts with nothing shown and the circle closed', () => {
    const f = memberSinceFrame(0);
    expect(f.kicker).toBe(0);
    expect(f.stats.every((s) => s.p === 0 && s.opacity === 0)).toBe(true);
    expect(f.wipe).toBe(0);
    expect(f.stampOn).toBe(0);
  });

  it('has every figure in before the circle opens', () => {
    const f = memberSinceFrame(0.45);
    expect(f.stats.every((s) => s.p === 1 && s.opacity === 1)).toBe(true);
    expect(f.stillCounting).toBe(1);
    expect(f.introOpacity).toBe(1);
  });

  it('ends on stamp 1 at rest, the figures covered', () => {
    const f = memberSinceFrame(1);
    expect(f.introOpacity).toBe(0);
    expect(f.wipe).toBe(1);
    expect(f.label).toBe(1);
    expect(f.stamp).toMatchObject({ opacity: 1, rotate: 0 });
    expect(Math.abs(f.stamp.y)).toBe(0);
    expect(f.caption2).toBe(1);
    expect(MEMBER_SINCE_TURN).toBe(0.55);
  });
});

// @vitest-environment node
import {
  commentCounts,
  countToday,
  recordCommentCount,
  recordVote,
  usedToday,
  votedFor,
} from './runtimeCache';

describe('comment counts per request', () => {
  it('kept per request; a function works from the recorded one, undefined writes nothing', async () => {
    expect(await commentCounts(['c1', 'c2'])).toEqual({});
    await recordCommentCount('c1', 2);
    await recordCommentCount('c1', (n) => (n === undefined ? undefined : n + 1));
    await recordCommentCount('c2', (n) => (n === undefined ? undefined : n + 1));
    expect(await commentCounts(['c1', 'c2'])).toEqual({ c1: 3 });
  });

  it('two requests recorded at the same time both keep their counts', async () => {
    await Promise.all([recordCommentCount('d1', 4), recordCommentCount('d2', 7)]);
    expect(await commentCounts(['d1', 'd2', 'd3'])).toEqual({ d1: 4, d2: 7 });
  });
});

describe('what a member voted for', () => {
  it('nothing recorded is null; votes and unvotes are kept per member', async () => {
    expect(await votedFor('v-a')).toBeNull();
    await recordVote('v-a', 'k1', true);
    await recordVote('v-a', 'k2', true);
    await recordVote('v-a', 'k1', true);
    await recordVote('v-a', 'k2', false);
    expect(await votedFor('v-a')).toEqual(['k1']);
    expect(await votedFor('v-b')).toBeNull();
  });
});

describe('daily write counts (Runtime Cache, in memory off Vercel)', () => {
  const day = new Date('2026-12-10T23:59:00Z');
  const next = new Date('2026-12-11T00:01:00Z');

  it('counts per member, per kind, per UTC day', async () => {
    expect(await usedToday('comment', 'm-a', day)).toBe(0);
    await countToday('comment', 'm-a', day);
    await countToday('comment', 'm-a', day);
    await countToday('request', 'm-a', day);
    expect(await usedToday('comment', 'm-a', day)).toBe(2);
    expect(await usedToday('request', 'm-a', day)).toBe(1);
    expect(await usedToday('comment', 'm-b', day)).toBe(0);
    expect(await usedToday('comment', 'm-a', next)).toBe(0);
  });
});

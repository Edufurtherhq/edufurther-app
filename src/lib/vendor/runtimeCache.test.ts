// @vitest-environment node
import { countToday, recordVote, usedToday, votedFor } from './runtimeCache';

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

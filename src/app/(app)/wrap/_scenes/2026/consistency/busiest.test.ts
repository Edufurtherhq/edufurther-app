import { describe, expect, it } from 'vitest';
import { busiestOf, isBusiest, latestBusiest, listMonths } from './busiest';

const year = (m: Record<number, number>) => Array.from({ length: 12 }, (_, i) => m[i + 1] ?? 0);

describe('busiestOf', () => {
  it('one top month', () => {
    expect(busiestOf(year({ 3: 4, 6: 2 }), 3)).toEqual({ kind: 'peak', months: [3] });
  });
  it('every tied month, in order', () => {
    expect(busiestOf(year({ 10: 3, 3: 3, 6: 3, 1: 1 }), 3)).toEqual({
      kind: 'peak',
      months: [3, 6, 10],
    });
  });
  it('all active months equal: steady', () => {
    expect(busiestOf(year({ 2: 2, 5: 2, 9: 2 }), 2)).toEqual({
      kind: 'steady',
      each: 2,
      months: [2, 5, 9],
      all: true,
    });
  });
  it('four or more tied at the top: steady, not every month', () => {
    expect(busiestOf(year({ 1: 3, 3: 3, 6: 3, 9: 3, 11: 1 }), 1)).toEqual({
      kind: 'steady',
      each: 3,
      months: [1, 3, 6, 9],
      all: false,
    });
  });
  it('a single active month stays the busiest (Mikail: 1 in September)', () => {
    expect(busiestOf(year({ 9: 1 }), 9)).toEqual({ kind: 'peak', months: [9] });
  });
  it('no sessions: the server month', () => {
    expect(busiestOf(year({}), 4)).toEqual({ kind: 'peak', months: [4] });
  });
  it('isBusiest is false on a steady year', () => {
    const b = busiestOf(year({ 2: 1, 5: 1 }), 2);
    expect(isBusiest(b, 2)).toBe(false);
  });
});

describe('latestBusiest', () => {
  it('the latest tied month', () => {
    expect(latestBusiest(year({ 1: 3, 6: 3, 9: 3, 11: 1 }), 1)).toBe(9);
  });
  it('steady: the last active month', () => {
    expect(latestBusiest(year({ 2: 2, 7: 2 }), 2)).toBe(7);
  });
});

describe('listMonths', () => {
  it('joins with "and"', () => {
    expect(listMonths(['March'])).toBe('March');
    expect(listMonths(['March', 'October'])).toBe('March and October');
    expect(listMonths(['March', 'June', 'October'])).toBe('March, June and October');
  });
});

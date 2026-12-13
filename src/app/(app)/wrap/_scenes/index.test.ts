import { toWrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';
import {
  designFor,
  platformDesignFor,
  resolveScenes,
  WIDE_2026,
  WIDE_PLATFORM_2026,
  withWide,
} from './index';
import { REGISTRY_2026 } from './2026/registry';
import { PLATFORM_2026 } from './platform2026/registry';

describe('scene registry', () => {
  it('picks the 2026 design for v2 and v3, and nothing for an unknown version', () => {
    expect(designFor('v2')?.barFrom).toBe('minutes');
    expect(designFor('v3')?.registry).toBe(designFor('v2')?.registry);
    expect(designFor('v9')).toBeNull();
  });

  it('plays the backend order, skipping scenes this design does not have yet', () => {
    const { registry } = designFor('v2')!;
    const keys = resolveScenes(registry, ['envelope', 'not_a_scene']).map((s) => s.key);
    expect(keys).toEqual(['envelope']);
  });

  it('selects each scene view from the letter', () => {
    const { registry } = designFor('v3')!;
    for (const wire of [goodnessLetter(), muhammadLetter()]) {
      const letter = toWrapLetter(wire);
      const [envelope] = resolveScenes(registry, letter.scenes);
      expect(envelope?.key).toBe('envelope');
    }
  });

  describe('wide arrangements (TEMPORARY with the layout switch)', () => {
    const wideKeys = (version: string) =>
      Object.values(designFor(version)!.registry)
        .filter((s) => s.wide)
        .map((s) => s.key)
        .sort();

    it('flags every letter scene with a two-column layout, in v2 and v3', () => {
      const expected = [
        'archetype',
        'consistency',
        'contents',
        'envelope',
        'goals',
        'letter',
        'member_since',
        'minutes',
        'reach',
        'recap',
        'returning',
        'reviews',
        'rhythm',
        'share',
        'stamps',
        'topics',
      ];
      expect(wideKeys('v2')).toEqual(expected);
      expect(wideKeys('v3')).toEqual(expected);
    });

    it('leaves momentum and rating on their phone drawing', () => {
      const { registry } = designFor('v2')!;
      for (const k of ['momentum', 'rating']) expect(registry[k]?.wide).toBeFalsy();
    });

    it('names only scenes the 2026 design has', () => {
      for (const k of WIDE_2026) expect(REGISTRY_2026[k]).toBeDefined();
    });

    it('flags a copy, leaving the registry and unflagged scenes as they were', () => {
      const flagged = withWide(REGISTRY_2026, new Set(['minutes']));
      expect(flagged.minutes?.wide).toBe(true);
      expect(REGISTRY_2026.minutes?.wide).toBeUndefined();
      expect(flagged.rating).toBe(REGISTRY_2026.rating);
    });
  });

  describe('the Platform wrap’s wide arrangements (PR 7f)', () => {
    it('flags every Platform scene but the outro, in every version that picks the design', () => {
      for (const v of ['v1', 'v2', 'v3']) {
        const { registry, order } = platformDesignFor(v)!;
        const wide = order.filter((k) => registry[k]?.wide);
        expect(wide).toEqual(order.filter((k) => k !== 'outro'));
        expect(registry.outro?.wide).toBeFalsy();
      }
    });

    it('names only scenes the design has, and leaves its registry as it was', () => {
      for (const k of WIDE_PLATFORM_2026) expect(PLATFORM_2026.registry[k]).toBeDefined();
      expect(PLATFORM_2026.registry.title?.wide).toBeUndefined();
    });
  });
});

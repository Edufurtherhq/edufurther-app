import { toWrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';
import { designFor, resolveScenes } from './index';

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
});

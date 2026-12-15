import { goodness, muhammad } from '../sceneTestKit';
import { archetypeFrame, isLongWord, selectArchetype } from './archetypeFrame';

describe('archetype scene maths', () => {
  it('splits "The" off the name and keeps the line and glyph', () => {
    expect(selectArchetype(goodness())).toEqual({
      article: 'The',
      word: 'Anchor',
      line: 'You’re the steady presence the whole community leans on.',
      stamp: { key: null, name: 'The Anchor', icon: 'anchor' },
      year: 2026,
    });
    expect(selectArchetype(muhammad())).toMatchObject({
      word: 'Wordsmith',
      stamp: { icon: 'edit_note' },
    });
  });

  it('keeps a name without "The" whole, and passes the glyph to the stamp as sent', () => {
    const l = goodness();
    l.content.archetype = { key: null, name: 'Bridge Builder', line: 'x', icon: 'not_a_glyph' };
    expect(selectArchetype(l)).toMatchObject({
      article: '',
      word: 'Bridge Builder',
      stamp: { key: null, name: 'Bridge Builder', icon: 'not_a_glyph' },
    });
  });

  it('sets a long word smaller, as V3 does', () => {
    expect(isLongWord('Anchor')).toBe(false);
    expect(isLongWord('Wordsmith')).toBe(true);
  });

  it('calls, drums, then lands the badge and name', () => {
    expect(archetypeFrame(0.1).callOpacity).toBe(1);
    expect(archetypeFrame(0.35).drumOpacity).toBe(1);
    const end = archetypeFrame(1);
    expect(end).toMatchObject({
      callOpacity: 0,
      drumOpacity: 0,
      goldOpacity: 1,
      badgeOpacity: 1,
      badgeScale: 1,
      badgeRotate: -3,
      nameOpacity: 1,
      nameY: 0,
      lineOpacity: 1,
    });
  });
});

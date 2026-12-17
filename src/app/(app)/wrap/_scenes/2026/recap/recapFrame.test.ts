import { goodness, muhammad } from '../sceneTestKit';
import { KEY_SCALE, recapFrame } from './recapFrame';
import { recapView } from './recapView';

describe('recapFrame', () => {
  it('starts zoomed in on the mosaic, the poster not yet there', () => {
    const f = recapFrame(0, [1, 6, 2, 4]);
    expect(f.tiles[0]?.scale).toBeCloseTo(3.6);
    expect(f.posterOpacity).toBe(0);
    expect(f.headOpacity).toBe(0);
    expect(f.confetti).toEqual([]);
  });

  it('mid-way the grid sits at its 3×3 places, below the heading, and the gold bursts', () => {
    const f = recapFrame(0.45, [1, 6, 2, 4]);
    // The design's resting grid: rows at 201, 330, 459 (150 + 51), a clear gap under the heading.
    expect(f.tiles[0]).toMatchObject({ x: 24, y: 201, scale: 1, opacity: 1 });
    expect(f.tiles[8]).toMatchObject({ x: 258, y: 459 });
    expect(f.confetti.length).toBeGreaterThan(0);
  });

  it('ends with four tiles on the poster and the rest gone', () => {
    const f = recapFrame(1, [1, 6, 2, 4]);
    expect(f.tiles[1]).toMatchObject({ x: 42, y: 213, scale: KEY_SCALE, opacity: 1, z: 5 });
    expect(f.tiles[6]).toMatchObject({ x: 201, y: 213 });
    expect(f.tiles[2]).toMatchObject({ x: 42, y: 388 });
    expect(f.tiles[4]).toMatchObject({ x: 201, y: 388 });
    for (const i of [0, 3, 5, 7, 8]) expect(f.tiles[i]?.opacity).toBe(0);
    expect(f.posterOpacity).toBe(1);
    expect(f.posterScale).toBe(1);
    expect(f.captionOpacity).toBe(1);
    expect(f.headOpacity).toBe(0);
    expect(f.confetti).toEqual([]);
  });
});

describe('recapView', () => {
  it('Goodness (V2): the design tiles from her figures; the share stays on the poster', () => {
    const v = recapView(goodness());
    expect(v.memberSince).toBe('Sept 2024');
    expect(v.tiles.map((t) => t.stat)).toEqual([
      '2024',
      '2,160',
      '21',
      '11',
      'The Anchor',
      'Wed',
      '33.6%',
      '42%',
      '5.0',
    ]);
    expect(v.tiles[5]?.label).toBe('busiest day · 33%');
    // The middle tile draws the archetype's own drawing (owner, 17 Dec), its glyph kept as the fallback.
    expect(v.tiles[4]?.icon).toBe('anchor');
    expect(v.tiles[4]?.mark).toEqual(goodness().content.archetype);
    // A weekday favourite: the week's glyph; the top topic: its own glyph (LetterV2 RECAP).
    expect(v.tiles[5]?.icon).toBe('event_repeat');
    expect(v.tiles[7]?.icon).toBe('description');
    expect(v.keys).toEqual([1, 6, 2, 4]);
  });

  it('a lighter year (V3): busiest month, stamps earned, and the day stays instead', () => {
    const v = recapView(muhammad());
    expect(v.tiles[3]?.icon).toBe('trending_up');
    // A weekend favourite: the weekend glyph (LetterV3 RECAP).
    expect(v.tiles[5]?.icon).toBe('weekend');
    expect(v.tiles[6]?.label).toBe('stamps earned');
    expect(v.keys).toEqual([1, 5, 2, 4]);
  });

  it("the archetype tile's glyph: the letter's own, the Anchor's when the font lacks it", () => {
    const l = goodness();
    const odd = {
      ...l,
      content: { ...l.content, archetype: { ...l.content.archetype!, icon: 'nope' } },
    };
    expect(recapView(odd).tiles[4]?.icon).toBe('anchor');
    const v3 = muhammad();
    expect(recapView(v3).tiles[4]?.icon).toBe(v3.content.archetype!.icon);
  });

  it('one session: the day tile names the day, with no share', () => {
    const l = muhammad();
    const v = recapView({
      ...l,
      figures: {
        ...l.figures,
        favouriteDay: 7,
        favouriteDayPct: 100,
        weekdays: [0, 0, 0, 0, 0, 0, 1],
      },
    });
    const day = v.tiles.find((t) => t.stat === 'Sun');
    expect(day?.label).toBe('the day of your session');
  });

  it('counts the stamps the letter has: two when backend drops the day stamp', () => {
    for (const n of [3, 2, 1]) {
      const l = muhammad();
      const v = recapView({
        ...l,
        content: { ...l.content, stamps: l.content.stamps.slice(0, n) },
      });
      const tile = v.tiles.find((t) => t.label === (n === 1 ? 'stamp earned' : 'stamps earned'));
      expect(tile?.stat).toBe(String(n));
    }
  });
});

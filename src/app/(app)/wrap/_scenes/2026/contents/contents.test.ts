import { warpContentsTime } from '@/lib/wrap/sound';
import { REGISTRY_2026 } from '../registry';
import { goodness, muhammad } from '../sceneTestKit';
import { CONTENTS_REST_T, contentsFrame, tileAt } from './contentsFrame';
import { selectContents } from './contentsView';

describe('selectContents', () => {
  it('V2: nine tiles, the letter order, each on its scene ground', () => {
    const v = selectContents(goodness(), REGISTRY_2026);
    expect(v.year).toBe(2026);
    expect(v.tiles.map((t) => t.key)).toEqual([
      'minutes',
      'reach',
      'consistency',
      'rhythm',
      'share',
      'topics',
      'rating',
      'archetype',
      'letter',
    ]);
    expect(v.tiles[0]).toEqual({
      key: 'minutes',
      label: 'Mentoring minutes',
      icon: 'schedule',
      ground: 'blue',
    });
    const arch = v.tiles.find((t) => t.key === 'archetype');
    expect(arch?.ground).toBe('navy');
    // The archetype tile draws this letter's glyph, as the design draws the Anchor's,
    // and its own drawing over it (owner, 17 Dec).
    expect(arch?.icon).toBe('anchor');
    expect(arch?.mark).toEqual(goodness().content.archetype);
  });

  it("the archetype tile: the letter's glyph, else the scene's own when the font lacks it", () => {
    const l = goodness();
    const odd = {
      ...l,
      content: { ...l.content, archetype: { ...l.content.archetype!, icon: 'not_a_glyph' } },
    };
    const arch = selectContents(odd, REGISTRY_2026).tiles.find((t) => t.key === 'archetype');
    expect(arch?.icon).toBe('workspace_premium');
    const v3 = selectContents(muhammad(), REGISTRY_2026).tiles.find((t) => t.key === 'archetype');
    expect(v3?.icon).toBe(muhammad().content.archetype!.icon);
  });

  it('V3: only the scenes it plays (momentum, no share): eight', () => {
    const keys = selectContents(muhammad(), REGISTRY_2026).tiles.map((t) => t.key);
    expect(keys).toContain('momentum');
    expect(keys).not.toContain('share');
    expect(keys).not.toContain('recap');
    expect(keys).toHaveLength(8);
  });
});

describe('contentsFrame', () => {
  it('lays the grid out three across, 117 and 129 apart', () => {
    expect(tileAt(0)).toEqual({ x: 24, y: 214 });
    expect(tileAt(4)).toEqual({ x: 141, y: 343 });
    expect(tileAt(8)).toEqual({ x: 258, y: 472 });
  });

  it('opens on the break, the confetti firing once the lines are up', () => {
    const f = contentsFrame(warpContentsTime(0.2), 9);
    expect(f.breakOpacity).toBe(1);
    expect(f.tiles.every((t) => t.opacity === 0 && !t.active)).toBe(true);
    expect(contentsFrame(0.1, 9).confetti).toEqual([]);
    expect(contentsFrame(0.3, 9).confetti).toHaveLength(48);
  });

  it('rests on the grid: every tile in and live, the break gone', () => {
    const f = contentsFrame(CONTENTS_REST_T, 9);
    expect(f.breakOpacity).toBe(0);
    expect(f.headOpacity).toBe(1);
    expect(f.tiles.every((t) => t.opacity === 1 && t.y === 0 && t.active)).toBe(true);
    expect(f.tiles[0]?.grow).toMatchObject({ x: 0, y: 0, sx: 1, sy: 1 });
  });

  it('ends with the first tile grown over the page and the rest gone', () => {
    const f = contentsFrame(1, 9);
    expect(f.tiles[0]?.grow).toEqual({
      x: -24,
      y: -214,
      sx: 390 / 108,
      sy: 780 / 120,
      rx: 0,
      ry: 0,
    });
    expect(f.tiles[0]?.labels).toBe(0);
    expect(f.tiles.slice(1).every((t) => t.opacity === 0 && !t.active)).toBe(true);
  });
});

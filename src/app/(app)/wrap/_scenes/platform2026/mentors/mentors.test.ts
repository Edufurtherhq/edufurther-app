import { mapPins, toPlatformWrap, type MapPin } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { MAX_PINS, placePins, project } from './globe';
import { mentorsFrame, selectMentors } from './mentorsFrame';

const pin = (code: string, name: string, mentors = 1): MapPin => ({ code, name, mentors });
/** The design's seven, in its order. */
const DESIGN = [
  pin('CA', 'Canada'),
  pin('GB', 'United Kingdom'),
  pin('DE', 'Germany'),
  pin('TR', 'Turkey'),
  pin('US', 'United States'),
  pin('MY', 'Malaysia'),
  pin('NZ', 'New Zealand'),
];
/** A pill's box, as globe.ts sizes it (without its gap). */
const boxOf = (p: { name: string; x: number; y: number }) => {
  const w = 44 + p.name.length * 9.4;
  return { l: p.x - w / 2, r: p.x + w / 2, t: p.y - 18, b: p.y + 18 };
};

describe('mentors globe', () => {
  it('keeps the design’s places for its seven countries', () => {
    const { placed, unplaced } = placePins(DESIGN);
    expect(unplaced).toBe(0);
    expect(placed.map((p) => [p.code, p.x, p.y])).toEqual([
      ['CA', 165, 440],
      ['GB', 330, 418],
      ['DE', 410, 486],
      ['TR', 395, 566],
      ['US', 140, 540],
      ['MY', 360, 660],
      ['NZ', 250, 740],
    ]);
  });

  it('projects a country the design does not place, clear of the others', () => {
    const pins = [...DESIGN.slice(0, 4), pin('NG', 'Nigeria'), pin('IE', 'Ireland')];
    const { placed, unplaced } = placePins(pins);
    expect(unplaced).toBe(0);
    expect(placed.map((p) => p.code)).toEqual(['CA', 'GB', 'DE', 'TR', 'NG', 'IE']);
    const boxes = placed.map(boxOf);
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        expect(a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).toBe(false);
      }),
    );
    // Lagos sits south of Germany's place and right of the globe's middle.
    const [x, y] = project(9.6, 8.1);
    expect(x).toBeLessThan(270);
    expect(y).toBeGreaterThan(486);
  });

  it('counts a country with no centroid, and any past the eighth, instead of pinning it', () => {
    expect(placePins([pin('ZZ', 'Nowhere'), ...DESIGN.slice(0, 2)]).unplaced).toBe(1);
    const many = [...DESIGN, pin('NG', 'Nigeria'), pin('IE', 'Ireland'), pin('NL', 'Netherlands')];
    const { placed, unplaced } = placePins(many);
    expect(placed.length).toBeLessThanOrEqual(MAX_PINS);
    expect(placed.length + unplaced).toBe(10);
  });
});

describe('mentors scene', () => {
  const wrap = toPlatformWrap(platformWrapFixture(), 'public');
  const view = selectMentors(wrap);

  it('pins each mentor country once, and names them all for screen readers', () => {
    expect(view.mentors).toBe(146);
    expect(view.countries).toEqual(mapPins(wrap.mentors).map((p) => p.name));
    expect(new Set(view.pins.map((p) => p.code)).size).toBe(view.pins.length);
    expect(view.pins.length + view.more).toBe(view.countries.length);
  });

  it('counts up in phase A, then hands over to the globe at 3 s', () => {
    expect(mentorsFrame(1.3 / 7.6, 146, 3).count).toBe(146);
    const a = mentorsFrame(2.0 / 7.6, 146, 3);
    expect(a).toMatchObject({ countOpacity: 1, headOpacity: 0, globeOpacity: 0 });
    const b = mentorsFrame(3.5 / 7.6, 146, 3);
    expect(b.countOpacity).toBe(0);
    expect(b.countY).toBe(-40);
    expect(b.headOpacity).toBe(1);
  });

  it('pops the pins on 0.3 s apart', () => {
    const f = mentorsFrame(4.0 / 7.6, 146, 3);
    expect(f.pins[0]!.opacity).toBeGreaterThan(0);
    expect(f.pins[1]!.opacity).toBe(0);
  });

  it('ends with every pin and the caption shown (the reduced-motion frame)', () => {
    const z = mentorsFrame(1, 146, 3);
    expect(z.captionOpacity).toBe(1);
    expect(z.pins.every((p) => p.opacity === 1 && Math.abs(p.scale - 1) < 1e-9)).toBe(true);
    expect(z.meridians).toHaveLength(6);
    z.meridians.forEach((k) => expect(k).toBeGreaterThanOrEqual(0));
  });
});

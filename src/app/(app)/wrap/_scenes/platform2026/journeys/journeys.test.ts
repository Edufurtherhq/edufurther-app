import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { resolvePlatformScenes } from '../../index';
import { PLATFORM_2026 } from '../registry';
import {
  along,
  curves,
  destinationTops,
  journeysFrame,
  originTops,
  selectJourneys,
} from './journeysFrame';

/** The design's names (PlatformWrap.dc.html s5). */
const ORI = ['Nigeria', 'Botswana', 'Ghana', 'Tanzania', 'Uganda', 'Malawi', 'Ethiopia'];
const DST = ['United Kingdom', 'United States', 'Canada', 'Germany', 'Australia'];
const keys = (w: ReturnType<typeof toPlatformWrap>) =>
  resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key);

describe('journeys scene', () => {
  it('reads the countries’ names, most first, and the team’s headline', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    w.content.journeysLine = '  Mentees from across Africa…  ';
    const v = selectJourneys(w);
    expect(v.headline).toBe('Mentees from across Africa…');
    expect(v.origins[0]).toBe('Nigeria');
    expect(v.destinations).toEqual([
      'United Kingdom',
      'United States',
      'Canada',
      'Germany',
      'Ireland',
    ]);
  });

  it('with no line from the team, a neutral headline that claims no region', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    w.content.journeysLine = null;
    expect(selectJourneys(w).headline).toBe('Mentees from near and far…');
    w.content.journeysLine = '   ';
    expect(selectJourneys(w).headline).toBe('Mentees from near and far…');
    w.figures.origins = w.figures.origins.slice(0, 1);
    expect(selectJourneys(w).headline).toBe('Mentees from Nigeria…');
  });

  it('skips the scene only when there is no country on either side', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    expect(keys(w)).toContain('journeys');
    w.figures.origins = [];
    expect(keys(w)).toContain('journeys');
    w.figures.destinations = [];
    expect(keys(w)).not.toContain('journeys');
  });

  it('puts seven origins and five destinations on the design’s own slots', () => {
    expect(originTops(7)).toEqual([300, 366, 432, 498, 564, 630, 696]);
    expect(destinationTops(5)).toEqual([330, 415, 500, 585, 670]);
    // Fewer stay centred on the hub.
    expect(originTops(1)).toEqual([498]);
    expect(destinationTops(2)).toEqual([457.5, 542.5]);
  });

  it('runs every path into the hub and out of it, as drawn', () => {
    const { from, to } = curves({ origins: ORI, destinations: DST });
    expect(from[0]).toEqual({ x0: 206, y0: 314, cx: 246, cy: 407, x1: 248, y1: 500 });
    expect(to[4]).toEqual({ x0: 292, y0: 500, cx: 296, cy: 592, x1: 334, y1: 684 });
    expect(along(from[0]!, 0)).toEqual([206, 314]);
    expect(along(from[0]!, 1)).toEqual([248, 500]);
  });

  it('starts empty: no headline, names or paths', () => {
    const f = journeysFrame(0, { origins: ORI, destinations: DST });
    expect(f).toMatchObject({ headOpacity: 0, hubOpacity: 0, endOpacity: 0 });
    expect(f.origins.every((o) => o.opacity === 0 && o.x === -24)).toBe(true);
    expect(f.destinations.every((o) => o.opacity === 0 && o.x === 24)).toBe(true);
    expect([...f.from, ...f.to].every((p) => p === 0)).toBe(true);
    expect([...f.fromDots, ...f.toDots].every((d) => d.opacity === 0)).toBe(true);
  });

  it('ends with everything in place (the reduced-motion frame)', () => {
    const f = journeysFrame(1, { origins: ORI, destinations: DST });
    expect(f).toMatchObject({ headOpacity: 1, hubOpacity: 1, endOpacity: 1 });
    expect(f.origins.every((o) => o.opacity === 1 && o.x === 0)).toBe(true);
    expect(f.destinations.every((o) => o.opacity === 1 && o.x === 0)).toBe(true);
    expect([...f.from, ...f.to].every((p) => p === 1)).toBe(true);
  });
});

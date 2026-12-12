import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { PLATFORM_2026 } from '../registry';
import { resolvePlatformScenes } from '../../index';
import {
  TOPICS_MAX,
  barShares,
  lastWord,
  selectPlatformTopics,
  topicsFrame,
  type PlatformTopic,
} from './topicsFrame';

/** The design's six (PlatformWrap.dc.html s4b). */
const DESIGN: PlatformTopic[] = [
  { slug: 'document-preparation', name: 'Document review', pct: 72 },
  { slug: 'scholarships-financial-aid', name: 'Scholarship & funding guidance', pct: 9 },
  { slug: 'school-selection', name: 'School selection', pct: 7 },
  { slug: 'program-selection', name: 'Program selection', pct: 5 },
  { slug: 'interview-preparation', name: 'Interview & visa preparation', pct: 4 },
  { slug: 'test-preparation', name: 'Test preparation', pct: 3 },
];

describe('topics scene', () => {
  it('draws at most six topics, most booked first', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    w.figures.topics = [...DESIGN, ...DESIGN].map((x, i) => ({
      slug: `${x.slug}-${i}`,
      displayName: x.name,
      pct: x.pct,
    }));
    const v = selectPlatformTopics(w);
    expect(v.topics).toHaveLength(TOPICS_MAX);
    expect(v.topics[0]).toEqual({
      slug: 'document-preparation-0',
      name: 'Document review',
      pct: 72,
    });
  });

  it('skips the scene in a year with no topics', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    expect(resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key)).toContain('topics');
    w.figures.topics = [];
    expect(resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key)).not.toContain('topics');
  });

  it('sets the top topic’s last word apart', () => {
    expect(lastWord('Document review')).toEqual(['Document ', 'review']);
    expect(lastWord('Scholarship & funding guidance')).toEqual([
      'Scholarship & funding ',
      'guidance',
    ]);
    expect(lastWord('Visas')).toEqual(['', 'Visas']);
  });

  it('draws the rest’s bars against the largest of them, not against 100', () => {
    expect(barShares(DESIGN)).toEqual([1, 7 / 9, 5 / 9, 4 / 9, 3 / 9]);
    expect(barShares(DESIGN.slice(0, 1))).toEqual([]);
  });

  it('starts empty: no card, no ring, no rows', () => {
    const f = topicsFrame(0, { topics: DESIGN });
    expect(f).toMatchObject({ cardOpacity: 0, cardY: 30, topPct: 0, ring: 0 });
    expect(f.rows.every((r) => r.opacity === 0 && r.grow === 0 && r.x === 40)).toBe(true);
  });

  it('ends with everything in place (the reduced-motion frame)', () => {
    const f = topicsFrame(1, { topics: DESIGN });
    expect(f).toMatchObject({ cardOpacity: 1, cardY: 0, cardScale: 1, topPct: 72 });
    expect(f.ring).toBeCloseTo(0.72);
    expect(f.rows).toHaveLength(5);
    expect(f.rows.every((r) => r.opacity === 1 && r.grow === 1 && r.x === 0)).toBe(true);
  });
});

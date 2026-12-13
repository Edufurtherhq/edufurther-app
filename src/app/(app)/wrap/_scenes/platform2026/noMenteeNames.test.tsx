import { render } from '@testing-library/react';
import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { mockCtl } from '../2026/sceneTestKit';
import { resolvePlatformScenes } from '../index';
import { lastDrawn } from '@/lib/og/_test/ogHarness';
import { PLATFORM_2026 } from './registry';

vi.mock('next/headers', () => ({ headers: async () => new Headers({ host: 'app.test' }) }));
vi.mock('next/og', async () => (await import('@/lib/og/_test/ogHarness')).nextOg);
vi.mock('@/lib/og/ogAssets', async (orig) => ({
  ...(await orig<typeof import('@/lib/og/ogAssets')>()),
  ...(await import('@/lib/og/_test/ogHarness')).assetStubs,
}));

/**
 * Owner rule: no mentee is named in a public output. Every registered scene,
 * drawn at rest and mid-way from a public read whose payload still carried
 * mentees' first names, shows none of them, in its text or its labels.
 */
describe('Platform wrap scenes on the public link', () => {
  const wire = platformWrapFixture();
  const names = wire.content.quotes.map((q) => q.first_name).filter((n): n is string => !!n);
  const w = toPlatformWrap(wire, 'public');
  const scenes = resolvePlatformScenes(PLATFORM_2026, w);

  it('has names in the payload to leak, and every scene to check', () => {
    expect(names.length).toBeGreaterThan(0);
    // A mentee's name that is also a mentor's would be thanked by right.
    const mentors = new Set(w.mentors.map((m) => m.firstName));
    expect(names.filter((n) => mentors.has(n))).toEqual([]);
    expect(scenes.map((s) => s.key)).toEqual(PLATFORM_2026.order);
  });

  it.each(scenes.map((s) => [s.key, s] as const))('%s names no mentee', (_, scene) => {
    for (const [t, reduced] of [
      [1, true],
      [0.5, false],
      [0.95, false],
    ] as const) {
      const { container, unmount } = render(
        <>{scene.render({ t, reduced, letter: w, ctl: mockCtl() })}</>,
      );
      const labels = [...container.querySelectorAll('[aria-label],[alt],[title]')].map((el) =>
        [el.getAttribute('aria-label'), el.getAttribute('alt'), el.getAttribute('title')].join(' '),
      );
      const said = [container.textContent ?? '', ...labels].join(' ');
      for (const name of names) expect(said).not.toContain(name);
      unmount();
    }
  });
});

/**
 * The link preview image (opengraph-image) is public too: drawn from a read
 * whose payload still carries the mentees' names (and every mentor's), it
 * shows none of them, only the year and its counts.
 */
describe('the Platform wrap link preview', () => {
  const wire = platformWrapFixture();
  const people = [
    ...wire.content.quotes.map((q) => q.first_name),
    ...wire.mentors.map((m) => m.first_name),
  ].filter((n): n is string => !!n);

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_VIEWER', 'mentee');
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify(wire), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('draws the year and its counts, and names no one', async () => {
    expect(people.length).toBeGreaterThan(0);
    const { default: Image } = await import('@/app/wrapped/[year]/opengraph-image');
    await Image({ params: Promise.resolve({ year: '2026' }) });
    const html = lastDrawn();
    expect(html).toContain('EduFurther 2026 Wrapped');
    expect(html).toContain('mentees');
    for (const name of people) expect(html).not.toContain(name);
  });
});

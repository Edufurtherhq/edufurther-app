import { render } from '@testing-library/react';
import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { mockCtl } from '../2026/sceneTestKit';
import { resolvePlatformScenes } from '../index';
import { PLATFORM_2026 } from './registry';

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

  it('has names in the payload to leak, and every scene of this batch to check', () => {
    expect(names.length).toBeGreaterThan(0);
    expect(scenes.map((s) => s.key)).toEqual(
      expect.arrayContaining(['journeys', 'rhythm', 'wins']),
    );
  });

  it.each(scenes.map((s) => [s.key, s] as const))('%s names no mentee', (_, scene) => {
    for (const [t, reduced] of [
      [1, true],
      [0.5, false],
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

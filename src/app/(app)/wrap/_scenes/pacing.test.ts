import { Player } from '../_engine/player';
import type { SceneEntry } from '../_engine/types';
import { CONTENTS_REST_T } from './2026/contents/contentsFrame';
import { REGISTRY_2026 } from './2026/registry';
import { PLATFORM_2026 } from './platform2026/registry';

const SLIDE = 6;
const FRAME = 50;

/**
 * Plays one scene through the real player on a hand-turned clock, a frame
 * every 50 ms, until it moves on: how long it was on screen, and whether any
 * frame after its rest point stood still.
 */
function play(scene: SceneEntry<object>) {
  let at = 0;
  let pending = null as (() => void) | null;
  const p = new Player(
    [scene, { ...scene, key: 'next' }],
    { slideSeconds: SLIDE, autoAdvance: true, reduced: false },
    {
      now: () => at,
      frame: (cb) => ((pending = cb), 1),
      cancel: () => (pending = null),
    },
  );
  p.start();
  const restT = scene.restT ?? 1;
  let lastT = 0;
  let stillAfterRest = 0;
  while (!p.getView().wipe && at < 120_000) {
    at += FRAME;
    const cb = pending;
    pending = null;
    cb?.();
    const { t, wipe } = p.getView();
    if (!wipe && lastT > restT && t <= lastT) stillAfterRest++;
    lastT = t;
  }
  p.stop();
  return { seconds: at / 1000, stillAfterRest };
}

const moving = (r: Record<string, SceneEntry<object>>) =>
  Object.values(r).filter((s) => s.initialMode === 'timeline' || s.initialMode === 'dwell');

describe('pacing (owner, 13 Dec: not too fast, never a blank frame)', () => {
  const scenes = [
    ...moving(REGISTRY_2026 as Record<string, SceneEntry<object>>),
    ...moving(PLATFORM_2026.registry as Record<string, SceneEntry<object>>),
  ];

  it.each(scenes.map((s) => [s.key, s] as const))(
    '%s: on screen for its animation and its reading time, never still past its rest point',
    (_key, scene) => {
      const d = scene.durationMs / 1000;
      const expected =
        scene.initialMode === 'dwell'
          ? Math.max(scene.minDwellSeconds ?? 0, d + SLIDE)
          : d + SLIDE / 2;
      const { seconds, stillAfterRest } = play(scene);
      // To the frame: it moves on at the first frame past its time.
      expect(seconds).toBeGreaterThanOrEqual(expected - 0.001);
      expect(seconds).toBeLessThanOrEqual(expected + (2 * FRAME) / 1000);
      expect(stillAfterRest).toBe(0);
    },
  );

  it('contents is read at its grid, before its first tile grows into the next scene', () => {
    expect(REGISTRY_2026.contents?.restT).toBe(CONTENTS_REST_T);
  });
});

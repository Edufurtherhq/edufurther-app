import { useEffect, useState } from 'react';
import type { WrapSceneKey } from '@/lib/api/data/wrapsWire';
import type { SceneControls } from '../../../_engine/types';

/**
 * A quiz's answer from earlier in this playback, read once as the scene
 * mounts: going back to a quiz opens on its answer, as the design does, not
 * on the question. `resume` runs once when there is one, to set the cue state
 * and restart the answer's timeline as the first answer did.
 */
export function useEarlierAnswer(
  ctl: SceneControls,
  key: WrapSceneKey,
  resume: (answer: number | string) => void,
): number | string | null {
  const [earlier] = useState(() => ctl.answered(key) ?? null);
  useEffect(() => {
    if (earlier !== null) resume(earlier);
    // Once, on entering: the earlier answer doesn't change after.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return earlier;
}

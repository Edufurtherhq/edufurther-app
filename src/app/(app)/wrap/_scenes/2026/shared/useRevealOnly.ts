import { useEffect } from 'react';
import type { SceneControls } from '../../../_engine/types';

/**
 * A quiz the server says not to ask (contract v2 rules: `minutes_guess`,
 * `day_guess` false): the scene opens on its answer. Once, as it mounts, it
 * marks itself done (so its "after" sounds play) and starts the answer's
 * timeline, as a guess would have. Nothing is recorded: there was no guess.
 */
export function useRevealOnly(ctl: SceneControls, on: boolean, answerMs: number) {
  useEffect(() => {
    if (!on) return;
    ctl.cueState({ done: true });
    ctl.setMode('timeline', answerMs);
    // Once, on entering: the rule doesn't change while the scene is up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

import { toWrapLetter, type WrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';
import { activeLetterV2, lightLetterV2 } from '@/lib/api/mock/wrapsV2';
import type { SceneControls } from '../../_engine/types';

/** Scene tests only: every control a spy, so a test reads what the scene asked of the letter. */
export function mockCtl() {
  return {
    setMode: vi.fn<SceneControls['setMode']>(),
    next: vi.fn<SceneControls['next']>(),
    goTo: vi.fn<SceneControls['goTo']>(),
    cue: vi.fn<SceneControls['cue']>(),
    cueState: vi.fn<SceneControls['cueState']>(),
    firstTap: vi.fn<SceneControls['firstTap']>(),
    toast: vi.fn<SceneControls['toast']>(),
    answer: vi.fn<SceneControls['answer']>(),
    answered: vi.fn<SceneControls['answered']>(() => undefined),
    saveGoals: vi.fn<SceneControls['saveGoals']>(async () => 'ok'),
    seal: vi.fn<SceneControls['seal']>(async () => 'ok'),
  } satisfies SceneControls;
}

/** The two mock letters as the app sees them: v2 (Goodness, with share) and v3 (Muhammad, topics). */
export const goodness = (): WrapLetter => toWrapLetter(goodnessLetter());
export const muhammad = (): WrapLetter => toWrapLetter(muhammadLetter());

/** Contract v2's two mentors: a busy year (Adaeze) and a first year (Tolu). */
export const active = (): WrapLetter => toWrapLetter(activeLetterV2());
export const light = (): WrapLetter => toWrapLetter(lightLetterV2());

/**
 * Backend's day tie (two days that earn the same stamp, as 9 Saturdays and 9
 * Sundays): the day stamp is kept, the rhythm scene dropped.
 */
export function dayTie(): WrapLetter {
  const l = active();
  return { ...l, scenes: l.scenes.filter((k) => k !== 'rhythm') };
}

import type { ReactNode } from 'react';
import { cx } from '@/lib/utils/cx';
import { wrapRootClassName } from '@/styles/wrap';
import { GROUND_TONE } from '../../_engine/grounds';
import grounds from '../../_engine/grounds.module.css';
import { LOCAL_WRITES, type Ground, type SceneControls } from '../../_engine/types';

/**
 * Stories only: a Platform scene on its ground, on the design's 540×960
 * canvas, its ink by the ground's tone, as the frame draws it.
 */
export function SceneStory({ ground, children }: { ground: Ground; children: ReactNode }) {
  return (
    <div
      className={cx(wrapRootClassName, grounds.ground)}
      data-ground={ground}
      style={{
        position: 'relative',
        width: 540,
        height: 960,
        overflow: 'hidden',
        background: 'var(--ground)',
        color: GROUND_TONE[ground] === 'dark' ? 'var(--white)' : 'var(--navy-900)',
      }}
    >
      {children}
    </div>
  );
}

const noop = () => {};

/** Stories only: controls that do nothing (the Platform scenes ask nothing of the frame). */
export const STORY_CTL: SceneControls = {
  ...LOCAL_WRITES,
  setMode: noop,
  next: noop,
  goTo: noop,
  cue: noop,
  cueState: noop,
  firstTap: noop,
  toast: noop,
  answer: noop,
  answered: () => undefined,
};

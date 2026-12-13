import { BrandLogo } from '@/components/atoms/BrandLogo/BrandLogo';
import { cx } from '@/lib/utils/cx';
import { wrap, wrapRootClassName } from '@/styles/wrap';
import { GROUND_TONE } from '../_engine/grounds';
import type { MountOffscreen, SceneControls, SceneEntry } from '../_engine/types';
import { captureOffscreen, stillControls } from './offscreen';
import styles from './sceneImage.module.css';

/** The letter's phone page, saved at 2× (780×1560), as the letter PNG is. */
export const SCENE_PAGE = { w: 390, h: 780 } as const;
const SCALE = 2;

/** What makes a page stand alone once shared: who it is and where to find them. */
export type SceneImageFooter = { lead: string; link: string };

/**
 * One scene's page as it is drawn (always the phone page, Card or Wide), at
 * rest, on its ground, with the EduFurther logo where the frame has it and,
 * in the bottom bar's place, the mentor's line and profile link. `answered`:
 * this playback's quiz answers, so a quiz is drawn as the mentor left it.
 */
export function SceneImage<L>({
  scene,
  letter,
  answered,
  footer,
  place,
}: {
  scene: SceneEntry<L>;
  letter: L;
  answered?: SceneControls['answered'];
  footer: SceneImageFooter;
  place?: (page: HTMLElement | null) => void;
}) {
  const ground = scene.ground(1);
  return (
    <div
      ref={place}
      className={cx(styles.page, styles.ground)}
      // A still image: interaction hints are not drawn, and the notes lie as a column.
      data-wrap-still=""
      data-ground={ground}
      data-tone={GROUND_TONE[ground]}
    >
      <div className={styles.scene}>
        {scene.render({ t: 1, reduced: true, dwell: 1, letter, ctl: stillControls(answered) })}
      </div>
      <BrandLogo width={120} height={16} className={styles.logo} alt="EduFurther" priority />
      <div className={styles.footer}>
        <span className={cx(wrap.mono, styles.lead)}>{footer.lead}</span>
        <span className={styles.link}>{footer.link}</span>
      </div>
    </div>
  );
}

/** The page as a PNG, through the wrap's one capture path. Loaded on the first share. */
export function renderScenePng<L>(
  scene: SceneEntry<L>,
  letter: L,
  mount: MountOffscreen,
  opts: { answered?: SceneControls['answered']; footer: SceneImageFooter },
): Promise<Uint8Array<ArrayBuffer>> {
  return captureOffscreen(
    mount,
    (place) => (
      <div className={cx(wrapRootClassName, styles.host)} aria-hidden inert>
        <SceneImage scene={scene} letter={letter} place={place} {...opts} />
      </div>
    ),
    SCENE_PAGE,
    SCALE,
  );
}

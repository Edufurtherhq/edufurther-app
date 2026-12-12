import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { EnvelopeFront } from '../envelope/EnvelopeFront';
import { Stamp, type StampFace } from '../stamp/Stamp';
import { stampsFrame, type StampsView } from './stampsFrame';
import styles from './StampsScene.module.css';

/** Each stamp keeps its own scene's face: 1 gold (member since), 2 blue, 3 mint (rhythm). */
const FACES: Record<number, StampFace> = { 1: 'gold', 2: 'blue', 3: 'mint' };
/** Where each lands on the envelope's front, and its tilt there. */
const PLACES = [
  { x: 18, tilt: -6 },
  { x: 120, tilt: 3 },
  { x: 222, tilt: -2 },
];
/** A stamp with no glyph (an unknown icon name): the frame alone. */
const GENERIC_ART = <rect x="7" y="7" width="166" height="206" rx="2" className={styles.frame} />;

/**
 * Contract v2's stamps scene: the year's stamps collect onto the envelope,
 * one thump each, before the archetype is revealed. Reduced motion: the
 * stamps on the envelope at rest. Read out once, as a list of names.
 */
export function StampsScene({ t, reduced, view }: SceneProps<StampsView>) {
  const f = stampsFrame(reduced ? 1 : t, view.stamps.length);
  const names = view.stamps.map((s) => s.name);
  if (!names.length) return null;
  return (
    <div className={styles.scene}>
      <p className="sr-only">{C.stampsSaid(names.join(', '))}</p>
      <div
        className={styles.head}
        style={{ opacity: f.head, transform: `translateY(${f.headY.toFixed(1)}px)` }}
        aria-hidden
      >
        <div className={cx(wrap.mono, styles.kicker)}>{C.stampsKicker}</div>
        <h2 className={cx(wrap.disp, styles.title)}>
          {C.stampsLead}
          <span className={cx(wrap.ital, styles.em)}>{C.stampsEm}</span>
        </h2>
      </div>

      <div
        className={styles.envelope}
        style={{
          opacity: f.envelope,
          transform: `translateY(${f.envelopeY.toFixed(1)}px) rotate(-3deg)`,
        }}
        aria-hidden
      >
        <EnvelopeFront year={view.year} seal={false} />
        {view.stamps.slice(0, PLACES.length).map((s, i) => {
          const place = PLACES[i]!;
          return (
            <div key={s.slot} className={styles.slot} style={{ left: place.x }}>
              <Stamp
                name={s.name}
                sub={s.sub}
                face={FACES[s.slot] ?? 'blue'}
                nameSize={22}
                tilt={place.tilt}
                drop={f.drops[i]!}
                art={GENERIC_ART}
                icon={s.icon}
              />
            </div>
          );
        })}
      </div>

      <div className={styles.foot} style={{ opacity: f.names }} aria-hidden>
        <p className={styles.sub}>{C.stampsSub}</p>
        <p className={cx(wrap.mono, styles.names)}>{names.join(' · ')}</p>
      </div>
    </div>
  );
}

'use client';

import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap } from '@/styles/wrap';
import type { SceneProps } from '../../../_engine/types';
import { ArchetypeStamp } from '../../../_parts/ArchetypeStamp';
import { WrapSeal } from '../../../_parts/WrapSeal';
import { Confetti } from '../shared/Confetti';
import { recapFrame } from './recapFrame';
import type { RecapView } from './recapView';
import styles from './RecapScene.module.css';

/**
 * The year at a glance (LetterV2/V3.dc.html scene 14, 11 s on its timeline):
 * the mosaic zooms out, four tiles settle on a white poster with the mentor's
 * name, and the year is signed off. Reduced motion: the poster at rest.
 */
export function RecapScene({ t, reduced, view }: SceneProps<RecapView>) {
  const f = recapFrame(reduced ? 1 : t, view.keys, view.tiles.length);
  return (
    <div className={styles.scene}>
      <div
        className={styles.head}
        style={{ opacity: f.headOpacity, transform: `translateY(${f.headY.toFixed(1)}px)` }}
      >
        <p className={cx(wrap.mono, styles.kicker)}>{C.recapKicker(view.year)}</p>
        <h1 className={cx(wrap.head, styles.title)}>
          {C.recapTitle(view.year)}
          <span className={cx(wrap.ital, styles.titleEm)}>{C.recapTitleEm}</span>
        </h1>
      </div>

      <div
        className={styles.poster}
        style={{ opacity: f.posterOpacity, transform: `scale(${f.posterScale.toFixed(3)})` }}
      >
        <div className={cx(wrap.air, styles.posterStripe)} />
        <div className={styles.posterHead}>
          <p className={cx(wrap.mono, styles.posterKicker)}>{C.recapPoster(view.year)}</p>
          <p className={cx(wrap.disp, styles.posterName)}>{view.firstName}</p>
        </div>
        <div className={styles.posterFoot}>
          <span className={styles.miniSeal}>
            <WrapSeal year={view.year} size="xs" className={styles.sealArt} />
          </span>
          <span className={cx(wrap.mono, styles.since)}>{C.mentorSince(view.memberSince)}</span>
        </div>
      </div>

      <ul className={styles.tiles} aria-label={C.recapList(view.year)}>
        {view.tiles.map((tile, i) => {
          const m = f.tiles[i];
          if (!m) return null;
          const arch = i === 4;
          return (
            <li
              key={i}
              className={cx(styles.tile, styles[tile.tone], arch && styles.arch)}
              style={{
                opacity: m.opacity,
                zIndex: m.z,
                transform: `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) scale(${m.scale.toFixed(4)})`,
              }}
            >
              <span className={styles.tileBody}>
                {tile.archetype ? (
                  // The tile's text names it; the stamp is the picture.
                  <ArchetypeStamp
                    archetype={tile.archetype}
                    year={view.year}
                    size="sm"
                    decorative
                  />
                ) : (
                  <Icon name={tile.icon} size={arch ? 40 : 18} />
                )}
                <span>
                  <span
                    className={cx(
                      wrap.disp,
                      styles.stat,
                      !arch && tile.stat.length > 4 && styles.statLong,
                    )}
                  >
                    {tile.stat}
                  </span>
                  <span className={styles.label}>{tile.label}</span>
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className={cx(wrap.ital, styles.caption)} style={{ opacity: f.captionOpacity }}>
        {C.recapCaption[0]}
        <span className={styles.your}>{C.recapCaption[1]}</span>
        {`${C.recapCaption[2]}${view.year}.`}
      </p>

      {!reduced && <Confetti pieces={f.confetti} />}
    </div>
  );
}

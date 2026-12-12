'use client';

import { useId } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { ICON_NAMES, type IconName } from '@/components/atoms/Icon/iconNames';
import { WRAP_HOME_COPY as C } from '@/lib/copy/wrap';
import { cx } from '@/lib/utils/cx';
import { wrap, wrapRootClassName } from '@/styles/wrap';
import { WrapSeal } from '../_parts/WrapSeal';
import styles from './WrapBanner.module.css';

const ICONS: ReadonlySet<string> = new Set(ICON_NAMES);
/**
 * The stamp's glyph: the archetype's, if the icon font has it; else the
 * letter. No archetype (null, contract v2) gets the letter too, never a blank.
 */
const stampIcon = (name: string | null): IconName =>
  name !== null && ICONS.has(name) ? (name as IconName) : 'mail';

export type WrapBannerProps = {
  year: number;
  /** From the edition (`banner`), never sample text. */
  firstName: string;
  archetypeIcon: string | null;
  body: string;
  onOpen: () => void;
  onLater: () => void;
};

/**
 * Mentor Home's wrap banner (PRD 32, Main.dc.html `bannerOn`): "{First},
 * you've got mail." with the edition's body, "Open your letter" and "Remind
 * me later", beside an envelope addressed to them and the wax seal.
 *
 * Wrap faces (ADR 0015): this module is loaded only through lazyPart, so the
 * wrap fonts never reach a Home visit without a banner. The drawing is
 * decorative (aria-hidden); the heading names the region.
 */
export function WrapBanner({
  year,
  firstName,
  archetypeIcon,
  body,
  onOpen,
  onLater,
}: WrapBannerProps) {
  const headId = useId();
  return (
    <section aria-labelledby={headId} className={cx(wrapRootClassName, styles.banner)}>
      <div aria-hidden className={cx(wrap.disp, styles.numeral)}>
        {year}
      </div>
      <div className={styles.copy}>
        <div className={styles.eyebrowRow}>
          <span className={styles.badge}>{C.badge}</span>
          <span className={cx(wrap.mono, styles.eyebrow)}>{C.eyebrow(year)}</span>
        </div>
        <h2 id={headId} className={cx(wrap.disp, styles.title)}>
          {C.gotMail(firstName)}
          <span className={cx(wrap.ital, styles.mail)}>{C.mail}</span>
        </h2>
        <p className={styles.body}>{body}</p>
        <div className={styles.actions}>
          <Button variant="primary" size="large" className={styles.open} onClick={onOpen}>
            <Icon name="drafts" size={20} />
            {C.open}
          </Button>
          <Button variant="ghost" size="large" className={styles.later} onClick={onLater}>
            {C.later}
          </Button>
        </div>
      </div>
      <div aria-hidden className={styles.art}>
        <div className={styles.envelope}>
          <svg width="240" height="160" viewBox="0 0 240 160" className={styles.folds}>
            <path d="M0,10 L120,92 L240,10" className={styles.flap} />
            <path d="M0,160 L92,74 M240,160 L148,74" className={styles.fold} />
          </svg>
          <div className={styles.stripe} />
          <div className={cx(wrap.pf, styles.stamp)}>
            <div className={styles.stampFace}>
              <Icon name={stampIcon(archetypeIcon)} size={20} />
              <span className={styles.stampYear}>{year}</span>
            </div>
          </div>
          <div className={styles.to}>
            <div className={cx(wrap.mono, styles.toLabel)}>{C.to}</div>
            <div className={cx(wrap.ital, styles.toName)}>{firstName}</div>
          </div>
        </div>
        <div className={styles.sealSpin}>
          <WrapSeal year={year} size="md" />
        </div>
      </div>
    </section>
  );
}

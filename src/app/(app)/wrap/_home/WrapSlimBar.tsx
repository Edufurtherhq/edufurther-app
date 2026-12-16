'use client';

import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_HOME_COPY as C } from '@/lib/copy/wrapHome';
import styles from './WrapSlimBar.module.css';

export type WrapSlimBarProps = {
  year: number;
  onOpen: () => void;
};

/**
 * The slim bar once the letter is sealed (or after a dismissal saved before
 * "Remind me later" left the design)
 * (Main.dc.html `bannerOff`): one line and "Open your letter". Plain app
 * type, no wrap faces, so it costs Home nothing to show.
 */
export function WrapSlimBar({ year, onOpen }: WrapSlimBarProps) {
  return (
    <div className={styles.bar}>
      <Icon name="mail" size={20} className={styles.icon} />
      <p className={styles.text}>
        <strong>{C.slimTitle(year)}</strong> {C.slimBody}
      </p>
      <Button variant="primary" size="small" className={styles.open} onClick={onOpen}>
        {C.open}
      </Button>
    </div>
  );
}

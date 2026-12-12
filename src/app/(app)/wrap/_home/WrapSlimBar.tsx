'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_HOME_COPY as C } from '@/lib/copy/wrapHome';
import styles from './WrapSlimBar.module.css';

export type WrapSlimBarProps = {
  year: number;
  onOpen: () => void;
  /** Just put off from the banner: focus lands here, not on <body>. */
  focusOnMount?: boolean;
};

/**
 * The slim bar after "Remind me later", or once the letter is sealed
 * (Main.dc.html `bannerOff`): one line and "Open your letter". Plain app
 * type, no wrap faces, so it costs Home nothing to show.
 */
export function WrapSlimBar({ year, onOpen, focusOnMount = false }: WrapSlimBarProps) {
  const open = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusOnMount) open.current?.focus();
  }, [focusOnMount]);
  return (
    <div className={styles.bar}>
      <Icon name="mail" size={20} className={styles.icon} />
      <p className={styles.text}>
        <strong>{C.slimTitle(year)}</strong> {C.slimBody}
      </p>
      <Button ref={open} variant="primary" size="small" className={styles.open} onClick={onOpen}>
        {C.open}
      </Button>
    </div>
  );
}

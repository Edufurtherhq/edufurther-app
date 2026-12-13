'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { usePatchWrapState, type WrapEdition } from '@/lib/api/data/wraps';
import type { WrapEntry } from '@/lib/analytics/events';
import { track } from '@/lib/analytics/track';
import { WRAP_HOME_COPY as C } from '@/lib/copy/wrapHome';
import { pushQuery } from '@/lib/utils/replaceQuery';
import { PLATFORM_WRAP_PAGE_LIVE, platformWrapHref, withWrapQuery } from '@/lib/utils/wrapQuery';
import { WrapSlimBar } from './WrapSlimBar';
import { homeLetterEdition, platformEdition, wrapEntryState } from './wrapEntryState';
import styles from './WrapHomeEntry.module.css';

// The banner carries the wrap faces (ADR 0015): its code and @font-face rules
// load only when a mentor has a banner to see. Quiet: it's an extra on Home,
// so a failed load shows nothing rather than an error.
const WrapBanner = lazyPart(() => import('./WrapBanner').then((m) => m.WrapBanner), {
  onDemand: true,
  quiet: true,
});

/** The longest Home waits for the wrap before drawing without it. */
export const WRAP_HOME_WAIT_MS = 1500;

/**
 * Home holds its skeleton until it knows whether the banner shows and, if it
 * does, its code is in: a banner landing above a drawn page pushed it all down
 * (CLS 0.8 on a phone). Never longer than WRAP_HOME_WAIT_MS: past that, Home
 * draws, and a late banner is the lesser cost.
 */
export function useWrapHomeReady(
  current: { data: readonly WrapEdition[] | null; isLoading: boolean; error: unknown },
  now: Date,
): boolean {
  const [timedOut, setTimedOut] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const settled = !current.isLoading || !!current.error;
  const banner =
    settled && !current.error && wrapEntryState(homeLetterEdition(current.data), now) === 'banner';
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), WRAP_HOME_WAIT_MS);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (banner) void WrapBanner.preload().then(() => setLoaded(true));
  }, [banner]);
  return timedOut || (settled && (!banner || loaded));
}

export type WrapHomeEntryProps = {
  /** /wraps/current; null while loading or after an error (Home shows nothing then). */
  editions: readonly WrapEdition[] | null;
  now: Date;
  /** The Platform wrap page exists (PR 7); off, Home shows no link to a 404. */
  platformPageLive?: boolean;
};

/**
 * Mentor Home's way into the year-end letter (PRD 32): the banner, the slim
 * bar after "Remind me later" or the seal, and the plain Platform wrap link.
 * An extra, not a section: loading, an error and the switch off ([]) all
 * render nothing, so Home is as it was. Opening puts ?wrap=<year> on the URL
 * (a new history entry, so Back closes the letter); WrapLetterFromUrl opens it.
 * Writes go through the wraps hooks, which stay local in Preview as user.
 */
export function WrapHomeEntry({
  editions,
  now,
  platformPageLive = PLATFORM_WRAP_PAGE_LIVE,
}: WrapHomeEntryProps) {
  const edition = homeLetterEdition(editions);
  const platform = platformEdition(editions);
  const { mutate } = usePatchWrapState(edition?.key ?? '');
  // Put off here: the slim bar at once, without waiting for the save. A failed
  // save just brings the banner back on a later visit.
  const [putOff, setPutOff] = useState(false);
  const state = wrapEntryState(
    edition && putOff ? { ...edition, bannerDismissed: true } : edition,
    now,
  );

  // Seen: once per mount per edition, when the banner is what's shown.
  const seen = useRef<string | null>(null);
  const key = edition?.key ?? null;
  useEffect(() => {
    if (state !== 'banner' || !key || seen.current === key) return;
    seen.current = key;
    track('wrap_entry_viewed', { edition: key, entry: 'banner' });
  }, [state, key]);

  const open = (from: Extract<WrapEntry, 'banner' | 'home_link'>) => {
    if (!edition) return;
    track('wrap_banner_clicked', {
      edition: edition.key,
      surface: from === 'banner' ? 'banner' : 'slim',
      action: 'open',
    });
    const { pathname, search } = window.location;
    pushQuery(withWrapQuery(pathname, new URLSearchParams(search), edition.year, from));
  };

  const later = () => {
    if (!edition) return;
    track('wrap_banner_clicked', {
      edition: edition.key,
      surface: 'banner',
      action: 'remind_later',
    });
    setPutOff(true);
    mutate({ bannerDismissed: true }, { onError: () => {} });
  };

  const showPlatform = !!platform && platformPageLive;
  if (state === 'none' && !showPlatform) return null;
  return (
    <>
      {edition && state === 'banner' && edition.banner && (
        <WrapBanner
          year={edition.year}
          firstName={edition.banner.firstName}
          archetypeKey={edition.banner.archetypeKey}
          archetypeIcon={edition.banner.archetypeIcon}
          body={edition.banner.body}
          onOpen={() => open('banner')}
          onLater={later}
        />
      )}
      {edition && state === 'slim' && (
        <WrapSlimBar year={edition.year} onOpen={() => open('home_link')} focusOnMount={putOff} />
      )}
      {showPlatform && (
        <p className={styles.platform}>
          <Link href={platformWrapHref(platform.year)}>{C.platform(platform.year)}</Link>
        </p>
      )}
    </>
  );
}

'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ErrorScreen } from '@/app/_shell/ErrorScreen';
import { PlatformShell, PlatformStatus } from '@/app/(app)/wrap/_shell/PlatformShell';
import { platformDesignFor, resolvePlatformScenes } from '@/app/(app)/wrap/_scenes';
import {
  usePlatformWrap,
  usePublicPlatformWrap,
  type PlatformWrap,
} from '@/lib/api/data/platformWrap';
import { retryAfterMinutes } from '@/lib/api/data/errors';
import { useViewer } from '@/lib/api/data/viewer';
import { useWrapsCurrent } from '@/lib/api/data/wraps';
import { track } from '@/lib/analytics/track';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { useMediaQuery } from '@/lib/utils/useMediaQuery';
import { useWrapSound } from '@/lib/wrap/sound';
import { useWrapFontsReady } from '@/styles/wrap';
import { platformEditionFor, readFor, type PlatformRead } from './platformRead';

/** The share link's referral parameter (`?ref=…`); its value is never sent anywhere. */
const REF_PARAM = 'ref';

/**
 * `/wrapped/{year}`: the only place that fetches. One address for everyone:
 * a signed-in mentor whose /wraps/current lists this year's Platform wrap
 * reads the private `/{key}/platform`; anyone else (a guest, a mentee, a
 * mentor while the edition isn't listed) reads the public `/public/{year}`,
 * which names no mentee. Four states: loading, failed (a 429 says when to try
 * again, and Try again waits it out), not found (the switch off: the app's
 * 404, not indexed), and the wrap itself.
 */
export function PlatformWrapScreen({ year }: { year: number }) {
  const router = useRouter();
  const viewer = useViewer();
  const member = viewer.kind === 'member' ? viewer : null;
  const current = useWrapsCurrent(member?.id ?? null);
  const read: PlatformRead = readFor(viewer.kind, current, year);
  const edition = read === 'member' ? platformEditionFor(current.data, year) : null;
  const priv = usePlatformWrap(edition?.key ?? null, member?.id ?? null);
  const pub = usePublicPlatformWrap(read === 'public' ? year : null);
  const q = read === 'member' ? priv : pub;

  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const sound = useWrapSound();
  const fontsReady = useWrapFontsReady();

  const wrap: PlatformWrap | null = q.data;
  const design = wrap ? platformDesignFor(wrap.edition.designVersion) : null;
  const scenes = useMemo(
    () => (wrap && design ? resolvePlatformScenes(design, wrap) : []),
    [wrap, design],
  );

  // Close: back into the app when they came from it, else EduFurther's front door.
  const onClose = useCallback(() => {
    const fromHere = document.referrer.startsWith(window.location.origin);
    if (fromHere && window.history.length > 1) router.back();
    else router.push('/');
  }, [router]);

  // Viewed: once per mount, when the wrap is on screen.
  const editionKey = wrap?.edition.key ?? null;
  const surface = wrap?.audience === 'member' ? 'in_app' : 'public';
  useEffect(() => {
    if (!editionKey) return;
    track('wrap_platform_viewed', { edition: editionKey, surface });
    if (surface === 'public') {
      const refPresent = new URLSearchParams(window.location.search).has(REF_PARAM);
      track('wrap_public_visit', { edition: editionKey, ref_present: refPresent });
    }
  }, [editionKey, surface]);

  const onSceneEnter = useCallback(
    (key: string, index: number) => {
      if (editionKey)
        track('wrap_scene_viewed', { edition: editionKey, scene_key: key, position: index + 1 });
    },
    [editionKey],
  );

  // Error before empty. A member's own list failed: Try again asks for it again.
  if (read === 'listFailed') {
    return (
      <PlatformStatus
        year={year}
        onClose={onClose}
        error={{ message: C.loadFailed(year), retry: current.retry }}
      />
    );
  }
  // A failed read with nothing to show.
  if (read !== 'waiting' && q.error && !wrap) {
    const busy = q.error.kind === 'rateLimited';
    const message = busy ? C.busy(retryAfterMinutes(q.error.retryAfter)) : C.loadFailed(year);
    return <PlatformStatus year={year} onClose={onClose} error={{ message, retry: q.retry }} />;
  }
  // Switched off (404), or a design this build doesn't have: the 404, not indexed.
  if (q.none || (wrap && (!design || scenes.length === 0))) {
    return (
      <>
        <meta name="robots" content="noindex" />
        <ErrorScreen type="notFound" landmark />
      </>
    );
  }
  if (!wrap || !fontsReady) return <PlatformStatus year={year} onClose={onClose} />;

  return (
    <PlatformShell
      wrap={wrap}
      year={wrap.edition.year}
      scenes={scenes}
      slideSeconds={wrap.edition.flags.slideSeconds}
      autoAdvance={wrap.edition.flags.autoAdvance}
      reduced={reduced}
      sound={sound}
      onSceneEnter={onSceneEnter}
    />
  );
}

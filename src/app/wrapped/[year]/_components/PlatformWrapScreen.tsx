'use client';

import { useCallback, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ErrorScreen } from '@/app/_shell/ErrorScreen';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { PlatformShell, PlatformStatus } from '@/app/(app)/wrap/_shell/PlatformShell';
import type { WrapLayout } from '@/app/(app)/wrap/_shell/wrapLayout';
import { platformDesignFor, resolvePlatformScenes } from '@/app/(app)/wrap/_scenes';
import {
  usePlatformWrap,
  usePublicPlatformWrap,
  type PlatformWrap,
} from '@/lib/api/data/platformWrap';
import { retryAfterMinutes } from '@/lib/api/data/errors';
import { isPreviewing } from '@/lib/api/data/previewStore';
import { useViewer } from '@/lib/api/data/viewer';
import { useWrapsCurrent } from '@/lib/api/data/wraps';
import { track } from '@/lib/analytics/track';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { shareOrCopy } from '@/lib/utils/shareLink';
import { useCopyText } from '@/lib/utils/useCopyText';
import { useMediaQuery } from '@/lib/utils/useMediaQuery';
import { REDUCED_MOTION_QUERY } from '@/lib/utils/reducedMotion';
import { useWrapSound } from '@/lib/wrap/sound';
import { useWrapFontsReady, wrap as w } from '@/styles/wrap';
import { platformEditionFor, platformShareUrl, readFor, type PlatformRead } from './platformRead';
import styles from './PlatformWrapScreen.module.css';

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
 *
 * `prelaunch` (the public read is off): nothing that names the wrap renders,
 * server or client, until a member's own read returns it (an admin's Preview
 * as user). Anyone the list doesn't name gets the 404 without a public read.
 */
export function PlatformWrapScreen({
  year,
  prelaunch = false,
}: {
  year: number;
  prelaunch?: boolean;
}) {
  const router = useRouter();
  const viewer = useViewer();
  const member = viewer.kind === 'member' ? viewer : null;
  const current = useWrapsCurrent(member?.id ?? null);
  const read: PlatformRead = readFor(viewer.kind, current, year);
  const edition = read === 'member' ? platformEditionFor(current.data, year) : null;
  const priv = usePlatformWrap(edition?.key ?? null, member?.id ?? null);
  const pub = usePublicPlatformWrap(read === 'public' && !prelaunch ? year : null);
  const q = read === 'member' ? priv : pub;

  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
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

  // Share (the in-app read only): the share sheet, else a copy; counted unless
  // an admin is previewing as this member.
  const { copy } = useCopyText(2000);
  const handle = member?.slug ?? null;
  const onShare = useCallback(
    (say: (text: string) => void) => {
      if (!editionKey) return;
      const url = platformShareUrl(window.location.origin, year, handle);
      void shareOrCopy({ title: C.title(year), text: C.shareText(year), url }, () =>
        copy(url),
      ).then((how) => {
        if (how === 'copy') say(C.shareCopied);
        if (how === 'failed') say(C.shareFailed);
        if ((how === 'native' || how === 'copy') && !isPreviewing())
          track('wrap_platform_shared', {
            edition: editionKey,
            method: how === 'native' ? 'share_sheet' : 'copy',
          });
      });
    },
    [editionKey, year, handle, copy],
  );

  // A visitor who isn't signed in: "Find a mentor" on the last page (PRD 32).
  const guest = viewer.kind === 'guest';
  // On the card it sits on the canvas; in Wide, in the bar's left column.
  const bottom = useCallback(
    ({ isLast, layout }: { isLast: boolean; layout: WrapLayout }) =>
      guest && isLast ? (
        <Link
          href="/explore"
          className={cx(w.btn, w.btnMint, w.focus, layout === 'wide' ? styles.ctaWide : styles.cta)}
        >
          {C.findMentor}
        </Link>
      ) : null,
    [guest],
  );

  // Card or Wide, chosen on a large screen (useWrapLayout skips a preview).
  const onLayoutChange = useCallback(
    (layout: WrapLayout) => {
      if (editionKey) track('wrap_layout_changed', { edition: editionKey, layout });
    },
    [editionKey],
  );

  const onSceneEnter = useCallback(
    (key: string, index: number) => {
      if (editionKey)
        track('wrap_scene_viewed', { edition: editionKey, scene_key: key, position: index + 1 });
    },
    [editionKey],
  );

  if (prelaunch) {
    const notFound = read === 'public' || q.none || (wrap && (!design || scenes.length === 0));
    // Error before empty; neither names the wrap.
    if (read === 'listFailed' || (read === 'member' && q.error && !wrap))
      return (
        <ErrorScreen
          type="serverError"
          landmark
          onRetry={read === 'listFailed' ? current.retry : q.retry}
        />
      );
    if (notFound)
      return (
        <>
          <meta name="robots" content="noindex" />
          <ErrorScreen type="notFound" landmark />
        </>
      );
    if (!wrap || !fontsReady)
      return (
        <main className={styles.neutral} aria-busy="true">
          <Spinner />
          <span className="sr-only">{C.loadingNeutral}</span>
        </main>
      );
  }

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
      onShare={wrap.audience === 'member' ? onShare : undefined}
      bottom={bottom}
      onLayoutChange={onLayoutChange}
    />
  );
}

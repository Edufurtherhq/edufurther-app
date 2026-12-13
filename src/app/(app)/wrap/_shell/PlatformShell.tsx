'use client';

import { useMemo, useRef, type ReactNode, type Ref } from 'react';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrapRootClassName } from '@/styles/wrap';
import type { SceneEntry, SoundPort } from '../_engine/types';
import { StoryFrame, type StoryBottomArgs, type StoryFrameCopy } from './StoryFrame';
import { StoryStatus } from './StoryStatus';
import statusStyles from './StoryStatus.module.css';
import styles from './PlatformShell.module.css';

/** The Platform wrap's frame words (stable: StoryFrame announces pages with it). */
const PLATFORM_FRAME_COPY: StoryFrameCopy = {
  page: C.page,
  prev: C.prev,
  next: C.next,
  sound: C.sound,
  pause: C.pause,
  play: C.play,
  close: C.close,
};

type PageProps = { year: number; children: ReactNode; busy?: boolean; ref?: Ref<HTMLElement> };

/**
 * The Platform wrap's page (`/wrapped/{year}`): the story stands on the wrap's
 * navy, on a page of its own (no app shell, no dialog: it is the page's main
 * content), so the same address works signed in and signed out.
 */
function PlatformPage({ year, children, busy, ref }: PageProps) {
  return (
    <main
      ref={ref}
      id="main"
      tabIndex={-1}
      aria-label={C.label(year)}
      aria-busy={busy || undefined}
      className={cx(styles.page, wrapRootClassName)}
    >
      {/* The page's one h1, on every scene; each scene reads as an h2 under it. */}
      <h1 className="sr-only">{C.title(year)}</h1>
      {children}
    </main>
  );
}

export type PlatformShellProps<W> = {
  wrap: W;
  year: number;
  scenes: readonly SceneEntry<W>[];
  slideSeconds: number;
  autoAdvance: boolean;
  reduced: boolean;
  sound: SoundPort;
  onSceneEnter?: (key: string, index: number) => void;
  bottom?: (args: StoryBottomArgs) => ReactNode;
  /** The in-app page's Share (StoryChrome's `share`); absent on the public read. */
  onShare?: (say: (text: string) => void) => void;
};

/**
 * The Platform wrap playing in the shared StoryFrame with its own chrome
 * (PlatformWrap.dc.html): no Close, since it is a page and Back leaves it.
 */
export function PlatformShell<W>({
  wrap,
  year,
  scenes,
  slideSeconds,
  autoAdvance,
  reduced,
  sound,
  onSceneEnter,
  bottom,
  onShare,
}: PlatformShellProps<W>) {
  const chrome = useMemo(
    () => ({
      kind: 'platform' as const,
      label: C.wrapped(year),
      replay: C.replay,
      ...(onShare && { share: { label: C.share, onShare } }),
    }),
    [year, onShare],
  );
  const ref = useRef<HTMLElement>(null);
  return (
    <PlatformPage ref={ref} year={year}>
      <StoryFrame
        story={wrap}
        scenes={scenes}
        slideSeconds={slideSeconds}
        autoAdvance={autoAdvance}
        reduced={reduced}
        sound={sound}
        copy={PLATFORM_FRAME_COPY}
        focusHome={ref}
        chrome={chrome}
        onSceneEnter={onSceneEnter}
        bottom={bottom}
      />
    </PlatformPage>
  );
}

type PlatformStatusProps = {
  year: number;
  onClose: () => void;
  /** Absent: loading. */
  error?: { message: string; retry: () => void };
};

/** The page while the wrap loads, or when it couldn't: the status card on the navy. */
export function PlatformStatus({ year, onClose, error }: PlatformStatusProps) {
  return (
    <PlatformPage year={year} busy={!error}>
      <div className={statusStyles.card}>
        <StoryStatus
          closeLabel={C.close}
          onClose={onClose}
          loading={C.loading(year)}
          error={error && { ...error, retryLabel: C.retry }}
        />
      </div>
    </PlatformPage>
  );
}

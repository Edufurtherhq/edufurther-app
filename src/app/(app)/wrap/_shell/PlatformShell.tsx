'use client';

import { useCallback, useMemo, useRef, type ReactNode, type Ref } from 'react';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { cx } from '@/lib/utils/cx';
import { wrapRootClassName } from '@/styles/wrap';
import type { SceneEntry, SoundPort } from '../_engine/types';
import { LayoutSwitch } from './LayoutSwitch';
import { StoryFrame, type StoryBottomArgs, type StoryFrameCopy } from './StoryFrame';
import { StoryStatus } from './StoryStatus';
import { useWrapLayout } from './useWrapLayout';
import { WideBar } from './WideBar';
import type { WrapLayout } from './wrapLayout';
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
  /** The page's own bottom content (a visitor's Find a mentor), drawn for the layout it is given. */
  bottom?: (args: StoryBottomArgs) => ReactNode;
  /** The reader chose Card or Wide (never called in a preview), for the event. */
  onLayoutChange?: (layout: WrapLayout) => void;
  /** The in-app page's Share (StoryChrome's `share`); absent on the public read. */
  onShare?: (say: (text: string) => void) => void;
};

/**
 * The Platform wrap playing in the shared StoryFrame with its own chrome
 * (PlatformWrap.dc.html): no Close, since it is a page and Back leaves it.
 * On a large screen the letter's Card/Wide choice (useWrapLayout, one choice
 * for both wraps): the switch top-left on the card, in Wide's bottom bar.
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
  onLayoutChange,
}: PlatformShellProps<W>) {
  const { layout, canSwitch, choose, claimFocus } = useWrapLayout(onLayoutChange);
  // Wide: the page's own content bottom left, the switch in the middle.
  const bar = useCallback(
    (args: StoryBottomArgs) => {
      const own = bottom?.(args);
      if (args.layout !== 'wide') return own;
      const middle = canSwitch && (
        <LayoutSwitch layout={layout} onChoose={choose} claimFocus={claimFocus} inBar />
      );
      if (!own && !middle) return null;
      return <WideBar start={own} middle={middle} />;
    },
    [bottom, canSwitch, layout, choose, claimFocus],
  );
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
        bottom={bar}
        layout={layout}
      />
      {canSwitch && layout !== 'wide' && (
        <LayoutSwitch layout={layout} onChoose={choose} claimFocus={claimFocus} />
      )}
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

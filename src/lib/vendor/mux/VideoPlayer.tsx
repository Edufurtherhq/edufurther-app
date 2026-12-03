'use client';

import { useEffect } from 'react';
import MuxPlayer from '@mux/mux-player-react';
import { cx } from '@/lib/utils/cx';
import { redactConsoleTokens } from './redactConsole';
import styles from './VideoPlayer.module.css';

// From the moment the player code is here: it logs its token on a failure.
if (typeof window !== 'undefined') redactConsoleTokens();

type Props = {
  playbackId: string;
  /** The signed playback token. A credential: never logged, stored or tracked. */
  token: string;
  /** The player failed to load or play (an expired token, the host down). */
  onError: () => void;
  className?: string;
};

/**
 * The phase A mock's playback ids (lib/api/mock/adminThankYou) start with
 * this. A host id never has a hyphen, so a real clip never matches; a mock one
 * never calls the host.
 */
const MOCK_PREFIX = 'mock-';

/**
 * Mux's player for one signed clip (`@mux/mux-player-react`): this folder is
 * where the video host enters. Viewer data stays here: Mux Data is off
 * (`disableTracking`, no beacons to its collector) and so are its cookies.
 * The token signs playback only, so there is no poster (it would need its
 * own thumbnail token) and no storyboard. Never autoplays.
 */
export function VideoPlayer({ playbackId, token, onError, className }: Props) {
  if (playbackId.startsWith(MOCK_PREFIX))
    return (
      <MockClip
        fails={playbackId === `${MOCK_PREFIX}fail`}
        onError={onError}
        className={className}
      />
    );
  return (
    <MuxPlayer
      className={className}
      playbackId={playbackId}
      tokens={{ playback: token }}
      streamType="on-demand"
      poster=""
      preload="metadata"
      disableTracking
      disableCookies
      onError={() => onError()}
    />
  );
}

/** Dev and CI only: a still frame where the clip would be, or a failure on cue. */
function MockClip({
  fails,
  onError,
  className,
}: {
  fails: boolean;
  onError: () => void;
  className?: string;
}) {
  useEffect(() => {
    if (fails) onError();
  }, [fails, onError]);
  return <div className={cx(className, styles.mock)} data-mock-clip="" />;
}

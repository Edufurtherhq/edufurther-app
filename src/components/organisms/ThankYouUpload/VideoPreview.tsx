'use client';

import { useRef, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { THANK_YOU_COPY as COPY } from '@/lib/copy/thankYou';
import { formatClipLength } from '@/lib/utils/videoDuration';
import type { PickedVideo } from './types';
import styles from './ThankYouUpload.module.css';

/**
 * The chosen file, 9:16 on ink-900 (Thank You Video.dc.html): the design's
 * play disc is a real play / pause button, and the length sits in a chip.
 * Nothing plays by itself. Keyed by the file's URL where it's used, so a
 * new file starts paused.
 */
export function VideoPreview({ video }: { video: PickedVideo }) {
  const el = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = el.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setPlaying(false));
    else v.pause();
  };
  return (
    <div className={styles.preview} role="group" aria-label={COPY.review.previewLabel}>
      {video.url && (
        <video
          ref={el}
          className={styles.video}
          src={video.url}
          preload="metadata"
          playsInline
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
      )}
      {video.url && video.problem !== 'notVideo' && (
        <button
          type="button"
          className={styles.play}
          aria-label={playing ? COPY.review.pause : COPY.review.play}
          onClick={toggle}
        >
          <Icon name={playing ? 'pause' : 'play_arrow'} size={28} />
        </button>
      )}
      {video.seconds !== null && (
        <span className={styles.chip}>
          <span className="sr-only">{COPY.review.lengthLabel} </span>
          {formatClipLength(video.seconds)}
        </span>
      )}
    </div>
  );
}

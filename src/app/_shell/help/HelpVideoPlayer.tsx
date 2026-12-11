'use client';

import { useState } from 'react';
import { HELP_COPY } from '@/lib/copy/help';
import { VideoPlayer } from '@/lib/vendor/mux/VideoPlayer';
import styles from './HelpVideoPlayer.module.css';

/**
 * An article's how-to clip (a public Mux id from the article), playing as
 * soon as it mounts: it mounts on the press of HelpArticle's Play. A clip
 * that fails says so; the steps are written below it anyway.
 */
export function HelpVideoPlayer({ playbackId, title }: { playbackId: string; title: string }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <p role="status" className={styles.videoFailed}>
        {HELP_COPY.article.videoFailed}
      </p>
    );
  return (
    <div className={styles.player} role="group" aria-label={title}>
      <VideoPlayer playbackId={playbackId} startPlaying onError={() => setFailed(true)} />
    </div>
  );
}

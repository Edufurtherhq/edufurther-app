'use client';

import { useId, useRef, useState } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_BOARD_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { useCopyText } from '@/lib/utils/useCopyText';
import { wrap } from '@/styles/wrap';
import styles from './CarouselPostText.module.css';

export type CarouselPostTextProps = {
  /** The edition's post text, every placeholder filled by the server ('' for none). */
  text: string;
  /** The edition's `carousel_download` switch: Download, Copy and the how-to show only with it. */
  canShare: boolean;
  /** The board's toast. */
  say: (text: string) => void;
  /** The text reached the clipboard (never after a refusal): the board counts it. */
  onCopied: () => void;
  onDownload: () => void;
  /** While the PDF is being made: "Preparing page 3 of 9". */
  progress: string | null;
};

/**
 * The post to go with the carousel and the buttons under it (CarouselV2/V3
 * "Post text · edit before posting", Download carousel PDF, Copy post text):
 * the text is theirs to edit, kept for this visit only, nothing saved. Copy
 * takes what is in the box now; a refused clipboard selects the text instead,
 * so Ctrl+C still works. Download is busy while the PDF is made.
 */
export function CarouselPostText({
  text,
  canShare,
  say,
  onCopied,
  onDownload,
  progress,
}: CarouselPostTextProps) {
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(text);
  const { copy } = useCopyText(1800);

  const onCopy = async () => {
    if (await copy(value)) {
      say(C.copied);
      onCopied();
      return;
    }
    box.current?.focus();
    box.current?.select();
    say(C.copyFailed);
  };

  const busy = progress !== null;
  return (
    <>
      {text && (
        <>
          <label htmlFor={id} className={cx(wrap.mono, styles.label)}>
            {C.postLabel}
          </label>
          <textarea
            ref={box}
            id={id}
            className={cx(styles.box, wrap.focus)}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </>
      )}
      {canShare && (
        <>
          <div className={styles.actions}>
            <button
              type="button"
              className={cx(styles.btn, styles.download, wrap.focus)}
              aria-busy={busy || undefined}
              // Still focusable while busy; a second press does nothing.
              aria-disabled={busy || undefined}
              onClick={() => {
                if (!busy) onDownload();
              }}
            >
              <Icon name="download" size={22} />
              {progress ?? C.download}
            </button>
            {text && (
              <button
                type="button"
                className={cx(styles.btn, styles.copy, wrap.focus)}
                onClick={() => void onCopy()}
              >
                <Icon name="content_copy" size={22} />
                {C.copy}
              </button>
            )}
          </div>
          <p className={styles.howTo}>{C.howTo}</p>
        </>
      )}
    </>
  );
}

'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { WRAP_BOARD_COPY as C } from '@/lib/copy/wrapCarousel';
import { cx } from '@/lib/utils/cx';
import { useCopyText } from '@/lib/utils/useCopyText';
import { wrap } from '@/styles/wrap';
import styles from './CarouselPostText.module.css';

export type CarouselPostTextProps = {
  /** The edition's post text, every placeholder filled by the server. */
  text: string;
  /** Show Copy: the edition's `carousel_download` switch. */
  canCopy: boolean;
  /** The board's toast. */
  say: (text: string) => void;
  /** The text reached the clipboard (never after a refusal): the board counts it. */
  onCopied: () => void;
  /** The buttons before Copy (6d: Download carousel PDF). */
  before?: ReactNode;
};

/**
 * The post to go with the carousel (CarouselV2/V3 "Post text · edit before
 * posting"): theirs to edit, kept for this visit only, nothing saved. Copy
 * takes what is in the box now. A refused clipboard selects the text instead,
 * so Ctrl+C still works.
 */
export function CarouselPostText({ text, canCopy, say, onCopied, before }: CarouselPostTextProps) {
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

  return (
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
      {(canCopy || before) && (
        <div className={styles.actions}>
          {before}
          {canCopy && (
            <button
              type="button"
              className={cx(styles.copy, wrap.focus)}
              onClick={() => void onCopy()}
            >
              <Icon name="content_copy" size={22} />
              {C.copy}
            </button>
          )}
        </div>
      )}
    </>
  );
}

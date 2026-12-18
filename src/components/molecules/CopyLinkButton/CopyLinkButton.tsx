'use client';

import { COPY_TEXT } from '@/lib/copy/copyText';
import { cx } from '@/lib/utils/cx';
import { useCopyText } from '@/lib/utils/useCopyText';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import styles from './CopyLinkButton.module.css';

type CopyLinkButtonProps = {
  /** e.g. "Copy share link for SOP draft review". */
  label: string;
  /** What goes on the clipboard: a share link, or any text (an admin's session ID). */
  text: string;
  /** The link is on the clipboard (never after a refused copy): the page counts the share. */
  onCopied?: () => void;
  /** Copying something other than a link (Admin Sessions' ID): its glyph, hover title and done line. */
  icon?: IconName;
  title?: string;
  copiedText?: string;
};

/**
 * Copy a share link (Session Types.dc.html row `copy`): the link icon turns to
 * a green check with "Link copied" above it for 1.8s, announced politely. If
 * the browser refuses the clipboard, it says so instead (ours).
 */
export function CopyLinkButton({
  label,
  text,
  onCopied,
  icon = 'link',
  title = COPY_TEXT.copyLink,
  copiedText = COPY_TEXT.linkCopied,
}: CopyLinkButtonProps) {
  const { state, copy } = useCopyText(1800);
  return (
    <span className={styles.wrap}>
      <button
        type="button"
        className={cx(styles.button, state === 'copied' && styles.copied)}
        aria-label={label}
        title={title}
        onClick={() => void copy(text).then((ok) => ok && onCopied?.())}
      >
        <Icon name={state === 'copied' ? 'check' : icon} size={20} />
      </button>
      <span
        role="status"
        aria-live="polite"
        className={cx(styles.tip, state !== 'idle' && styles.shown)}
      >
        {state === 'copied'
          ? copiedText
          : state === 'failed'
            ? // Copy confirmed by design (reply 2026-09-29, #9).
              COPY_TEXT.failed
            : ''}
      </span>
    </span>
  );
}

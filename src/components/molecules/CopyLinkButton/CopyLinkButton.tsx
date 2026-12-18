'use client';

import { cx } from '@/lib/utils/cx';
import { useCopyText } from '@/lib/utils/useCopyText';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import styles from './CopyLinkButton.module.css';

type CopyLinkButtonProps = {
  /** e.g. "Copy share link for SOP draft review". */
  label: string;
  /** What goes on the clipboard: a share link, or any text (an admin's session ID). */
  url: string;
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
  url,
  onCopied,
  icon = 'link',
  title = 'Copy share link',
  copiedText = 'Link copied',
}: CopyLinkButtonProps) {
  const { state, copy } = useCopyText(1800);
  return (
    <span className={styles.wrap}>
      <button
        type="button"
        className={cx(styles.button, state === 'copied' && styles.copied)}
        aria-label={label}
        title={title}
        onClick={() => void copy(url).then((ok) => ok && onCopied?.())}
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
              'Couldn’t copy. Try again.'
            : ''}
      </span>
    </span>
  );
}

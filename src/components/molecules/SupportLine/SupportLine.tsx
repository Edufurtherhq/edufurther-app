import { followLinkProps, type FollowLink } from '@/components/atoms/ExternalLink/ExternalLink';
import { cx } from '@/lib/utils/cx';
import styles from './SupportLine.module.css';

type SupportLineProps = {
  /** "Having a problem?"; none when the line before already says why. */
  lead?: string;
  /** "Contact support"; none for a stacked block that only says something small. */
  linkLabel?: string;
  /** A prefilled `mailto:` to support (supportMailto): a plain link. */
  href?: string;
  /**
   * Instead of `href`: one of our routes that records something (Move to
   * Google Meet, Try again), as a FollowLink. `linkLabel` carries any ↗ (followLabel).
   */
  follow?: FollowLink;
  /**
   * `inline`: one quiet line, the lead and the link side by side (the card's
   * last row). `stacked`: the lead, the link under it, then `caption`
   * (Session Join.dc.html `troubleQuiet` / `otherQuiet`, decision 392).
   */
  variant?: 'inline' | 'stacked';
  /** Stacked: a divider above, in the card's own tint. None: no divider. */
  divider?: 'warning' | 'info';
  /** Stacked: a small line under the link ("Opens Google Meet in a new tab."). */
  caption?: string;
  /** Stacked: `dark` over the call's dark ground (light words). */
  tone?: 'light' | 'dark';
  /** Stacked: centred (a card's own column), or from the start (beside an icon). */
  align?: 'center' | 'start';
};

/**
 * "Having a problem? Contact support": one quiet line with a way out. Stacked,
 * the same parts as a short block ("Still not opening?" / Move to Google
 * Meet ↗ / "Opens Google Meet in a new tab."), on any ground.
 */
export function SupportLine({
  lead,
  linkLabel,
  href,
  follow,
  variant = 'inline',
  divider,
  caption,
  tone = 'light',
  align = 'center',
}: SupportLineProps) {
  const stacked = variant === 'stacked';
  const className = cx(styles.link, stacked && styles.action);
  const link =
    linkLabel &&
    (follow ? (
      <a className={className} {...followLinkProps(follow, linkLabel)}>
        {linkLabel}
      </a>
    ) : (
      <a className={className} href={href}>
        {linkLabel}
      </a>
    ));
  if (stacked)
    return (
      <div
        className={cx(
          styles.stacked,
          divider && styles[divider],
          tone === 'dark' && styles.dark,
          align === 'start' && styles.start,
        )}
      >
        {lead && <span className={styles.lead}>{lead}</span>}
        {link}
        {caption && <span className={styles.caption}>{caption}</span>}
      </div>
    );
  return (
    <p className={styles.line}>
      {lead && <>{lead} </>}
      {link}
    </p>
  );
}

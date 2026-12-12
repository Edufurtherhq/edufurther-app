import styles from './SupportLine.module.css';

type SupportLineProps = {
  /** "Having a problem?"; none when the line before already says why. */
  lead?: string;
  /** "Contact support". */
  linkLabel: string;
  /** A prefilled `mailto:` to support (supportMailto). */
  href: string;
};

/** "Having a problem? Contact support": one quiet line with a way to reach support. */
export function SupportLine({ lead, linkLabel, href }: SupportLineProps) {
  return (
    <p className={styles.line}>
      {lead && <>{lead} </>}
      <a href={href} className={styles.link}>
        {linkLabel}
      </a>
    </p>
  );
}

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ExternalLink } from '@/components/atoms/ExternalLink/ExternalLink';
import { Icon } from '@/components/atoms/Icon/Icon';
import type { IconName } from '@/components/atoms/Icon/iconNames';
import { HELP_COPY, HELP_PAGES, type HelpContact, type HelpPage } from '@/lib/copy/help';
import styles from './HelpFooter.module.css';

type HelpFooterProps = {
  /** The page it sits on: its own card is left out. */
  current: HelpPage;
  /** Where "Message the team" goes (the contact helper's answer for this viewer). */
  contact: HelpContact;
  /** Message the team was pressed (analytics). */
  onMessage?: () => void;
};

/**
 * HelpFooter.dc.html: the bottom of Help centre, Feature requests and What's
 * new. Links to the other two pages, then a way to a person, so a human is
 * never hidden behind self-service.
 */
export function HelpFooter({ current, contact, onMessage }: HelpFooterProps) {
  return (
    <nav aria-label={HELP_COPY.footer.label} className={styles.footer}>
      <ul className={styles.grid}>
        {HELP_PAGES.filter((p) => p.page !== current).map((p) => (
          <li key={p.page}>
            {/* Feature requests and What's new ship later: no prefetch until they do. */}
            <Link href={p.href} prefetch={false} className={styles.card}>
              <CardBody icon={p.icon} title={p.title} line={p.line} />
            </Link>
          </li>
        ))}
        <li>
          <ExternalLink
            href={contact.href}
            newTab={contact.newTab}
            label={HELP_COPY.footer.message}
            className={styles.card}
            onClick={onMessage}
          >
            <CardBody
              icon="support_agent"
              title={HELP_COPY.footer.message}
              line={HELP_COPY.footer.messageLine}
            />
          </ExternalLink>
        </li>
      </ul>
    </nav>
  );
}

function CardBody({ icon, title, line }: { icon: IconName; title: string; line: ReactNode }) {
  return (
    <>
      <Icon name={icon} size={24} className={styles.icon} />
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.line}>{line}</span>
      </span>
      <Icon name="chevron_right" size={20} className={styles.chevron} />
    </>
  );
}

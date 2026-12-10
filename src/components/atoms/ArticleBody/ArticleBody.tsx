import { useMemo } from 'react';
import { cx } from '@/lib/utils/cx';
import styles from './ArticleBody.module.css';

type ArticleBodyProps = {
  /**
   * HTML that our own route already sanitised against an allowlist (the
   * ProductLift vendor module): never pass anything else. Scripts, styles,
   * iframes and event attributes are gone before it reaches the browser.
   */
  html: string;
  className?: string;
};

/** The sanitiser opens outside links in a new tab; the name says so, as ExternalLink's does. */
const NEW_TAB_LINK = /(<a\b[^>]*\btarget="_blank"[^>]*>[\s\S]*?)(<\/a>)/g;
const NEW_TAB_NOTE = '<span class="sr-only"> (opens in a new tab)</span>';

/**
 * One article's written body (HelpArticle.dc.html): numbered steps for an
 * ordered list, a "Good to know" box for a blockquote, links in blue.
 */
export function ArticleBody({ html, className }: ArticleBodyProps) {
  // Adds only our own fixed text: nothing from the article is unescaped here.
  const body = useMemo(() => html.replace(NEW_TAB_LINK, `$1${NEW_TAB_NOTE}$2`), [html]);
  return (
    <div
      className={cx(styles.body, className)}
      // Sanitised on the server (see `html`); React can't render rich text otherwise.
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

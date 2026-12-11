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

/** An anchor that opens a new tab, however its target is quoted or cased. */
const NEW_TAB_LINK = /<a\b([^>]*\btarget\s*=\s*["']?_blank\b["']?[^>]*)>([\s\S]*?)<\/a>/gi;

/**
 * The sanitiser opens outside links in a new tab. Like `newTabProps`, the name
 * says so in one aria-label (a space-led sr-only span can lose its words,
 * failure log #51). The label is the link's own text, tags stripped; text is
 * already entity-encoded, and `"` is escaped so the attribute can't be left.
 */
export function nameNewTabLinks(html: string): string {
  return html.replace(NEW_TAB_LINK, (whole, attrs: string, inner: string) => {
    if (/\baria-label\s*=/i.test(attrs)) return whole;
    const text = inner
      .replace(/<[^>]*>/g, '')
      .replace(/"/g, '&quot;')
      .trim();
    if (!text) return whole;
    return `<a${attrs} aria-label="${text} (opens in a new tab)">${inner}</a>`;
  });
}

/**
 * One article's written body (HelpArticle.dc.html): numbered steps for an
 * ordered list, a "Good to know" box for a blockquote, links in blue.
 */
export function ArticleBody({ html, className }: ArticleBodyProps) {
  const body = useMemo(() => nameNewTabLinks(html), [html]);
  return (
    <div
      className={cx(styles.body, className)}
      // Sanitised on the server (see `html`); React can't render rich text otherwise.
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

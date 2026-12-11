import type { HelpArticleLinkItem } from '@/components/molecules/HelpArticleList/HelpArticleList';
import type { HelpRelated } from '@/components/organisms/HelpArticle/HelpArticle';
import type { HelpContact } from '@/lib/copy/help';
import { TEAM_EMAIL_BODY, TEAM_EMAIL_SUBJECT, teamContact } from '@/lib/config/help';
import { supportMailto } from '@/lib/utils/mailto';
import type { HelpArticleSummary, HelpIndex, HelpRole } from '@/types/help';
import type { HelpHomeData } from './HelpHomeView';

/** Popular holds four (Help.dc.html), the most opened first. */
const POPULAR = 4;
/** Related under an article: the topic's other articles, at most three (Help.dc.html). */
const RELATED = 3;

export const articleHref = (key: string) => `/help/articles/${encodeURIComponent(key)}`;

/**
 * The index lists don't say whether an article has a video (only the article
 * does), so a list row shows the article icon until the route sends it.
 */
function linkItem(a: HelpArticleSummary, section: string): HelpArticleLinkItem {
  return { key: a.key, title: a.title, href: articleHref(a.key), hasVideo: false, section };
}

/** The index as the home draws it: Popular, then each topic that has articles. */
export function homeData(index: HelpIndex): HelpHomeData {
  const all = index.sections.flatMap((s) => s.articles.map((a) => ({ a, section: s.title })));
  const popular = [...all]
    .sort((x, y) => y.a.views - x.a.views)
    .slice(0, POPULAR)
    .map(({ a, section }) => linkItem(a, section));
  const topics = index.sections
    .filter((s) => s.articles.length > 0)
    .map((s) => ({
      id: s.slug,
      title: s.title,
      articles: s.articles.map((a) => linkItem(a, s.title)),
    }));
  return { popular, topics };
}

/** Search results as rows, each with its topic's name. */
export function resultItems(results: HelpArticleSummary[], index: HelpIndex | null) {
  const titles = new Map(index?.sections.map((s) => [s.slug, s.title]) ?? []);
  return results.map((a) => linkItem(a, titles.get(a.section) ?? ''));
}

/** An article's lead (its excerpt) and its topic's other articles, from the index. */
export function articleContext(index: HelpIndex | null, key: string) {
  for (const s of index?.sections ?? []) {
    const me = s.articles.find((a) => a.key === key);
    if (!me) continue;
    const related: HelpRelated[] = s.articles
      .filter((a) => a.key !== key)
      .slice(0, RELATED)
      .map((a) => ({ key: a.key, title: a.title, href: articleHref(a.key) }));
    return { lead: me.excerpt, related };
  }
  return { lead: '', related: [] };
}

/**
 * Where "Message the team" goes (teamContact decides by role). The team call
 * opens in a new tab, as the account menu's "Talk to our team"; with no call
 * link configured, a mentee gets the support email too.
 */
export function helpContact(role: HelpRole, callUrl: string): HelpContact {
  const c = teamContact(role);
  if (c.kind === 'email') return { href: c.href, newTab: false };
  if (callUrl) return { href: callUrl, newTab: true };
  return { href: supportMailto(TEAM_EMAIL_SUBJECT, TEAM_EMAIL_BODY), newTab: false };
}

import type { HelpArticleLinkItem } from '@/components/molecules/HelpArticleList/HelpArticleList';
import { articleHref } from '@/app/_shell/help/helpArticles';
import type { HelpArticleSummary, HelpIndex } from '@/types/help';
import type { HelpHomeData } from './HelpHomeView';

/** Popular holds four (Help.dc.html), the most opened first. */
const POPULAR = 4;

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

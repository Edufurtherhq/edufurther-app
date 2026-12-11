import type { HelpArticleBlock, HelpRelated } from '@/components/organisms/HelpArticle/HelpArticle';
import type { HelpArticle, HelpIndex } from '@/types/help';
import { HelpVideoPlayer } from './HelpVideoPlayer';

/**
 * A Help article as both places draw it: the Help centre's article page and
 * the "How this works" panel other screens open (HelpPanel).
 */

/** Related under an article: the topic's other articles, at most three (Help.dc.html). */
const RELATED = 3;

export const articleHref = (key: string) => `/help/articles/${encodeURIComponent(key)}`;

export type HelpArticleData = {
  key: string;
  title: string;
  section: string;
  body: HelpArticleBlock[];
  related: HelpRelated[];
};

/**
 * An article's topic's other articles, from the index. No lead: ProductLift
 * has no summary field, and its description_short (the excerpt's old source)
 * is the first paragraph cut short, so a lead repeated the body (staging D1).
 */
export function articleContext(index: HelpIndex | null, key: string) {
  for (const s of index?.sections ?? []) {
    const me = s.articles.find((a) => a.key === key);
    if (!me) continue;
    const related: HelpRelated[] = s.articles
      .filter((a) => a.key !== key)
      .slice(0, RELATED)
      .map((a) => ({ key: a.key, title: a.title, href: articleHref(a.key) }));
    return { related };
  }
  return { related: [] };
}

/** The article for HelpArticle: its videos become players mounted on Play. */
export function toArticleView(a: HelpArticle, ctx: { related: HelpRelated[] }): HelpArticleData {
  const body: HelpArticleBlock[] = a.body.map((b) =>
    b.kind === 'html'
      ? b
      : {
          kind: 'video',
          length: null,
          player: () => <HelpVideoPlayer playbackId={b.playbackId} title={a.title} />,
        },
  );
  return {
    key: a.key,
    title: a.title,
    section: a.sectionTitle,
    body,
    related: ctx.related,
  };
}

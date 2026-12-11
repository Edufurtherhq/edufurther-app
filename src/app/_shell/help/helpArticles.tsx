import type { HelpArticleBlock, HelpRelated } from '@/components/organisms/HelpArticle/HelpArticle';
import type { HelpArticle, HelpIndex } from '@/types/help';
import { HelpVideoPlayer } from './HelpVideoPlayer';

/**
 * A Help article as both places draw it: the Help centre's article page and
 * the "How this works" panel other screens open (HelpPanel).
 */

/** Related under an article: at most three (Help.dc.html). */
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
 * Related under an article: the article's own hand-picked list (ProductLift's
 * "Related articles", taken out of the body), kept to what this role's index
 * has, in its order. With none left, the topic's other articles. No lead:
 * ProductLift has no summary field, and its description_short (the excerpt's
 * old source) is the first paragraph cut short, so a lead repeated the body
 * (staging D1).
 */
export function articleContext(index: HelpIndex | null, key: string, picked: string[] = []) {
  const sections = index?.sections ?? [];
  const toRelated = (a: { key: string; title: string }): HelpRelated => ({
    key: a.key,
    title: a.title,
    href: articleHref(a.key),
  });
  const byKey = new Map(sections.flatMap((s) => s.articles).map((a) => [a.key, a]));
  const chosen = picked.flatMap((k) => {
    const a = k === key ? undefined : byKey.get(k);
    return a ? [toRelated(a)] : [];
  });
  if (chosen.length > 0) return { related: chosen.slice(0, RELATED) };
  const mine = sections.find((s) => s.articles.some((a) => a.key === key));
  const related = (mine?.articles ?? [])
    .filter((a) => a.key !== key)
    .slice(0, RELATED)
    .map(toRelated);
  return { related };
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

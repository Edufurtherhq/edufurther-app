import 'server-only';
import type {
  FeatureRequest,
  FeatureRequestComment,
  FeatureRequestDetail,
  FeatureRequestList,
  FeatureRequestSort,
  HelpArticle,
  HelpArticleSummary,
  HelpIndex,
  HelpRole,
  HelpSearch,
  HelpSection,
  WhatsNew,
  WhatsNewUpdate,
} from '@/types/help';
import {
  ProductLiftError,
  getPost,
  listComments,
  listPosts,
  listSections,
  searchPosts,
  type PlComment,
  type PlPost,
  type ReadCache,
} from './client';
import {
  BOARDS,
  HELP_SECTIONS,
  HELP_SECTION_ORDER,
  REQUEST_STATUS_LABEL,
  ROADMAP_LANES,
  SHIPPED_RECENTLY,
  STAGING_TEST_SECTION_ID,
  WHATS_NEW_TAG_LABEL,
  changelogTag,
  forAudience,
  includeDrafts,
  isProductionEnv,
  requestCategory,
  requestStatus,
  requestVisible,
  requestWritable,
  roadmapLane,
  roleTags,
} from './config';
import { toBodyBlocks, toPlainText } from './sanitize';

/**
 * ProductLift → our Help model. Each read names its cache window: articles
 * change when the team edits them, requests when members vote.
 */
export const HELP_CACHE: ReadCache = { revalidate: 300, tags: ['help'] };
export const SEARCH_CACHE: ReadCache = { revalidate: 60, tags: ['help'] };
export const REQUESTS_CACHE: ReadCache = { revalidate: 60, tags: ['requests'] };
export const WHATS_NEW_CACHE: ReadCache = { revalidate: 300, tags: ['whats-new'] };

/** Search: how many results come back (what a member may type: HELP_SEARCH_MIN/MAX). */
export const SEARCH_LIMIT = 20;

/** What's new keeps this many updates. */
export const WHATS_NEW_UPDATES = 20;

const EXCERPT_MAX = 200;

function excerpt(post: PlPost): string {
  const text = toPlainText(post.excerpt || post.description).replace(/\s+/g, ' ');
  return text.length > EXCERPT_MAX ? `${text.slice(0, EXCERPT_MAX - 1).trimEnd()}…` : text;
}

/**
 * Published, or a draft where drafts are read (dev/preview); and not held for
 * moderation. `strict` (articles and the changelog, which the team drafts
 * unpublished): a post that doesn't say whether it is published is hidden
 * where drafts aren't read, so a list that leaves the field out never shows
 * a draft in production. Requests are members' own posts, never drafts.
 */
function shown(post: PlPost, strict = false): boolean {
  if (!includeDrafts() && (post.published === false || (strict && post.published === null)))
    return false;
  return post.moderation === null || post.moderation === 'approved';
}
const shownStrict = (post: PlPost) => shown(post, true);

// ---- Help centre ----------------------------------------------------------------

async function sectionsFor(role: HelpRole) {
  const sections = await listSections(BOARDS.help.id, HELP_CACHE);
  const byId = new Map(sections.map((s) => [s.id, s]));
  return HELP_SECTION_ORDER.flatMap((id) => {
    const cfg = HELP_SECTIONS[id]!;
    const pl = byId.get(id);
    if (!pl || pl.hidden || !forAudience(cfg.audience, role)) return [];
    return [{ id, cfg, title: pl.title, description: pl.description }];
  });
}

/**
 * Articles carry a role tag (mentee, mentor or both). Lists don't return
 * tags, so the list is read once per tag that shows to this role (ProductLift
 * filters by `tag_id`); an article with no role tag is not shown yet. If a
 * list ever returns tags, every row must carry one of this role's, so a list
 * that ignored `tag_id` still never shows another role's article.
 */
async function articlesFor(role: HelpRole): Promise<PlPost[]> {
  const mine = roleTags(role);
  const lists = await Promise.all(
    mine.map((tagId) =>
      listPosts({ tab: BOARDS.help.slug, tagId, orderBy: 'title', direction: 'asc' }, HELP_CACHE),
    ),
  );
  const seen = new Map<string, PlPost>();
  for (const post of lists.flat()) if (!seen.has(post.key)) seen.set(post.key, post);
  const posts = [...seen.values()];
  const withTags = posts.some((p) => p.tags.length > 0);
  return posts
    .filter((p) => shownStrict(p) && (!withTags || mine.some((t) => p.tags.includes(t))))
    .sort((a, b) => a.title.localeCompare(b.title, 'en'));
}

function toSummary(post: PlPost): HelpArticleSummary | null {
  const cfg = post.sectionId !== null ? HELP_SECTIONS[post.sectionId] : undefined;
  if (!cfg) return null;
  return {
    key: post.key,
    title: post.title,
    excerpt: excerpt(post),
    section: cfg.slug,
    views: post.views,
    draft: post.published === false,
  };
}

export async function getHelpIndex(role: HelpRole): Promise<HelpIndex> {
  const [sections, posts] = await Promise.all([sectionsFor(role), articlesFor(role)]);
  const out: HelpSection[] = sections.map((s) => ({
    slug: s.cfg.slug,
    title: s.title,
    description: s.description,
    icon: s.cfg.icon,
    articles: posts
      .filter((p) => p.sectionId === s.id)
      .map(toSummary)
      .filter((a): a is HelpArticleSummary => a !== null),
  }));
  return { role, sections: out };
}

/**
 * One article, for this role only: on the help board, shown here (drafts
 * rule), in a section this role sees, and tagged for this role or both.
 * Anything else is "not found", so nothing says an article exists elsewhere.
 */
export async function getHelpArticle(key: string, role: HelpRole): Promise<HelpArticle> {
  const [post, sections] = await Promise.all([getPost(key, HELP_CACHE), sectionsFor(role)]);
  const section = sections.find((s) => s.id === post.sectionId);
  const tagged = roleTags(role).some((t) => post.tags.includes(t));
  if (post.tabId !== BOARDS.help.id || !shownStrict(post) || !section || !tagged)
    throw new ProductLiftError('not_found', 404);
  return {
    key: post.key,
    title: post.title,
    section: section.cfg.slug,
    sectionTitle: section.title,
    body: toBodyBlocks(post.description),
    updatedAt: post.updatedAt,
    draft: post.published === false,
  };
}

/**
 * Help search: ProductLift's relevance order, kept to the articles this role
 * sees. It asks for ProductLift's most (100), filters by role, then keeps
 * SEARCH_LIMIT, so other roles' stronger matches never crowd out this role's.
 */
export async function searchHelp(query: string, role: HelpRole): Promise<HelpSearch> {
  const [keys, index] = await Promise.all([
    searchPosts({ query, tabId: BOARDS.help.id, limit: SEARCH_FETCH }, SEARCH_CACHE),
    getHelpIndex(role),
  ]);
  const byKey = new Map(index.sections.flatMap((s) => s.articles).map((a) => [a.key, a]));
  const results = keys.flatMap((k) => {
    const a = byKey.get(k);
    return a ? [a] : [];
  });
  return { query, results: results.slice(0, SEARCH_LIMIT) };
}

/** ProductLift's search page maximum (openapi.json: limit 1–100). */
const SEARCH_FETCH = 100;

// ---- Feature requests ---------------------------------------------------------------

function toRequest(post: PlPost): FeatureRequest {
  const status = requestStatus(post.statusId);
  return {
    key: post.key,
    title: post.title,
    excerpt: excerpt(post),
    status,
    statusLabel: REQUEST_STATUS_LABEL[status],
    category: requestCategory(post.categoryIds),
    votes: post.votes,
    comments: post.comments,
    createdAt: post.createdAt,
  };
}

const REQUEST_BOARDS: number[] = [BOARDS.requests.id, BOARDS.roadmap.id];

/** A request shown here: on Feedback or Roadmap, under the staging rule, and shown. */
function requestShown(post: PlPost): boolean {
  return (
    post.tabId !== null &&
    REQUEST_BOARDS.includes(post.tabId) &&
    requestVisible(post.sectionId) &&
    shown(post)
  );
}

const time = (iso: string | null) => (iso ? Date.parse(iso) || 0 : 0);

/**
 * Feature requests: the Feedback board, and in production the Roadmap board
 * too (a request the team plans moves there, and still shows as Planned or
 * In progress). Outside production only the staging section is read.
 */
export async function getFeatureRequests(sort: FeatureRequestSort): Promise<FeatureRequestList> {
  const prod = isProductionEnv();
  const order = sort === 'top' ? 'votes_count' : 'created_at';
  const reads = [
    listPosts(
      {
        tab: BOARDS.requests.slug,
        section: prod ? undefined : STAGING_TEST_SECTION_ID,
        orderBy: order,
        direction: 'desc',
      },
      REQUESTS_CACHE,
    ),
  ];
  if (prod)
    reads.push(
      listPosts({ tab: BOARDS.roadmap.slug, orderBy: order, direction: 'desc' }, REQUESTS_CACHE),
    );
  // A list may leave tab_id out: the board it was read from says it.
  const [feedback, roadmap = []] = await Promise.all(reads);
  const withTab = (posts: PlPost[], tabId: number) =>
    posts.map((p) => (p.tabId === null ? { ...p, tabId } : p));
  const posts = [
    ...withTab(feedback!, BOARDS.requests.id),
    ...withTab(roadmap, BOARDS.roadmap.id),
  ].filter(requestShown);
  const newest = (a: PlPost, b: PlPost) => time(b.createdAt) - time(a.createdAt);
  posts.sort(sort === 'top' ? (a, b) => b.votes - a.votes || newest(a, b) : newest);
  return { sort, requests: posts.map(toRequest) };
}

/** "Kemi Okafor" → "Kemi O.": enough to tell members apart, no more. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A member';
  if (parts.length === 1) return parts[0]!;
  return `${parts[0]} ${parts[parts.length - 1]![0]!.toUpperCase()}.`;
}

function toComment(c: PlComment): FeatureRequestComment {
  const team = c.authorRole === 'admin';
  return {
    id: c.id,
    author: team ? 'EduFurther team' : shortName(c.authorName),
    team,
    body: toPlainText(c.comment),
    createdAt: c.createdAt,
    parentId: c.parentId,
  };
}

export async function getFeatureRequest(key: string): Promise<FeatureRequestDetail> {
  const post = await getPost(key, REQUESTS_CACHE);
  if (!requestShown(post)) throw new ProductLiftError('not_found', 404);
  const comments = await listComments(key, REQUESTS_CACHE);
  return {
    request: { ...toRequest(post), body: toBodyBlocks(post.description, 'member') },
    comments: comments
      .filter((c) => c.moderation === null || c.moderation === 'approved')
      .map(toComment)
      .filter((c) => c.body !== '')
      .sort((a, b) => time(a.createdAt) - time(b.createdAt)),
    writable: requestWritable(post.sectionId),
  };
}

// ---- What's new ------------------------------------------------------------------------

export async function getWhatsNew(): Promise<WhatsNew> {
  const [changelog, roadmap] = await Promise.all([
    listPosts(
      {
        tab: BOARDS.changelog.slug,
        orderBy: 'latest_status_change',
        direction: 'desc',
        maxPages: 1,
      },
      WHATS_NEW_CACHE,
    ),
    listPosts({ tab: BOARDS.roadmap.slug, orderBy: 'order', direction: 'asc' }, WHATS_NEW_CACHE),
  ]);
  const shipped = (p: PlPost) => p.statusChangedAt ?? p.createdAt;
  const updates: WhatsNewUpdate[] = changelog
    .filter(shownStrict)
    .sort((a, b) => time(shipped(b)) - time(shipped(a)))
    .slice(0, WHATS_NEW_UPDATES)
    .map((p) => {
      const tag = changelogTag(p.statusId);
      return {
        key: p.key,
        title: p.title,
        summary: toPlainText(p.descriptionChangelog || p.description),
        tag,
        tagLabel: WHATS_NEW_TAG_LABEL[tag],
        date: shipped(p),
      };
    });
  const lanes = ROADMAP_LANES.map(({ id, label }) => {
    let posts = roadmap.filter((p) => shown(p) && roadmapLane(p.statusId) === id);
    if (id === 'shipped')
      posts = posts.sort((a, b) => time(shipped(b)) - time(shipped(a))).slice(0, SHIPPED_RECENTLY);
    return {
      id,
      label,
      items: posts.map((p) => ({ key: p.key, title: p.title, summary: excerpt(p) })),
    };
  });
  return { updates, lanes };
}

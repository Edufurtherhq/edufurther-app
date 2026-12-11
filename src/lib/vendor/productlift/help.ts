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
  REQUEST_STATUS_TONE,
  ROADMAP_LANES,
  SHIPPED_RECENTLY,
  STAGING_TEST_SECTION_ID,
  WHATS_NEW_TAG_LABEL,
  WHATS_NEW_TAG_TONE,
  changelogTag,
  forAudience,
  includeDrafts,
  isProductionEnv,
  requestArea,
  requestStatus,
  requestVisible,
  requestWritable,
  roadmapLane,
  roleTags,
} from './config';
import { toArticleBody, toBodyBlocks, toPlainText } from './sanitize';
import { commentCounts, recordCommentCount } from '../runtimeCache';

// Cache windows: articles change when the team edits them, requests when members vote.
export const HELP_CACHE: ReadCache = { revalidate: 300, tags: ['help'] };
export const SEARCH_CACHE: ReadCache = { revalidate: 60, tags: ['help'] };
export const REQUESTS_CACHE: ReadCache = { revalidate: 60, tags: ['requests'] };
export const WHATS_NEW_CACHE: ReadCache = { revalidate: 300, tags: ['whats-new'] };

/** Search: how many results come back (what a member may type: HELP_SEARCH_MIN/MAX). */
export const SEARCH_LIMIT = 20;

/** What's new keeps this many updates. */
export const WHATS_NEW_UPDATES = 20;

const EXCERPT_MAX = 200;

/**
 * A row's snippet, from the description's own text, cut on a word with one
 * "…". Never ProductLift's description_short: that is the description cut at
 * ~150 characters with "..." added, so as a lead it repeats the first paragraph.
 */
function excerpt(post: PlPost): string {
  const text = toPlainText(post.description).replace(/\s+/g, ' ').trim();
  if (text.length <= EXCERPT_MAX) return text;
  const cut = text.slice(0, EXCERPT_MAX - 1);
  const space = cut.lastIndexOf(' ');
  // One long word: cut inside it rather than leave almost nothing.
  const head = space > EXCERPT_MAX / 2 ? cut.slice(0, space) : cut;
  return `${head.replace(/[\s.,;:!?…-]+$/u, '')}…`;
}

/**
 * Published (or drafts are read), and not held for moderation. `strict` (team-drafted
 * posts): no is_published field also counts as a draft, so production fails closed.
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
 * A board's posts for a role: those tagged for it or for both, never the other
 * role's or untagged ones (the knowledge base's rule, for every list a role
 * sees). Lists don't return tags, so the list is read once per role tag
 * (`tag_id`). If rows ever carry tags, each must carry one of this role's: an
 * ignored `tag_id` fails closed.
 */
async function forRole(
  role: HelpRole,
  read: (tagId: string) => Promise<PlPost[]>,
): Promise<PlPost[]> {
  const mine = roleTags(role);
  const lists = await Promise.all(mine.map(read));
  const seen = new Map<string, PlPost>();
  for (const post of lists.flat()) if (!seen.has(post.key)) seen.set(post.key, post);
  const posts = [...seen.values()];
  const withTags = posts.some((p) => p.tags.length > 0);
  return withTags ? posts.filter((p) => mine.some((t) => p.tags.includes(t))) : posts;
}

async function articlesFor(role: HelpRole): Promise<PlPost[]> {
  const posts = await forRole(role, (tagId) =>
    listPosts({ tab: BOARDS.help.slug, tagId, orderBy: 'title', direction: 'asc' }, HELP_CACHE),
  );
  return posts.filter(shownStrict).sort((a, b) => a.title.localeCompare(b.title, 'en'));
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

/** One article for this role only; anything else is "not found", revealing nothing. */
export async function getHelpArticle(key: string, role: HelpRole): Promise<HelpArticle> {
  const [post, sections] = await Promise.all([getPost(key, HELP_CACHE), sectionsFor(role)]);
  const section = sections.find((s) => s.id === post.sectionId);
  const tagged = roleTags(role).some((t) => post.tags.includes(t));
  if (post.tabId !== BOARDS.help.id || !shownStrict(post) || !section || !tagged)
    throw new ProductLiftError('not_found', 404);
  const { body, relatedKeys } = toArticleBody(post.description, role);
  return {
    key: post.key,
    title: post.title,
    section: section.cfg.slug,
    sectionTitle: section.title,
    body,
    relatedKeys: relatedKeys.filter((k) => k !== post.key),
    updatedAt: post.updatedAt,
    draft: post.published === false,
  };
}

/**
 * ProductLift's relevance order, kept to this role's articles. Filter before the cut,
 * so other roles' stronger matches never crowd this role's out.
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
export const SEARCH_FETCH = 100;

// ---- Feature requests ---------------------------------------------------------------

function toRequest(post: PlPost): FeatureRequest {
  const status = requestStatus(post.statusId);
  return {
    key: post.key,
    title: post.title,
    excerpt: excerpt(post),
    status,
    statusLabel: REQUEST_STATUS_LABEL[status],
    statusTone: REQUEST_STATUS_TONE[status],
    category: requestArea(post.categoryIds),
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

/** Feedback, plus Roadmap in production (planned requests move there); else staging only. */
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
  // comments_count can lag behind; what a request's page counted is at least as true.
  const counted = await commentCounts(posts.map((p) => p.key));
  const requests = posts.map((p) =>
    toRequest({ ...p, comments: Math.max(p.comments, counted[p.key] ?? 0) }),
  );
  return { sort, requests };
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
  const comments = (await listComments(key, REQUESTS_CACHE))
    .filter((c) => c.moderation === null || c.moderation === 'approved')
    .map(toComment)
    .filter((c) => c.body !== '')
    .sort((a, b) => time(a.createdAt) - time(b.createdAt));
  // The comments shown are the count (comments_count can stay 0); the list reads it back.
  await recordCommentCount(key, comments.length);
  return {
    request: {
      ...toRequest({ ...post, comments: comments.length }),
      body: toBodyBlocks(post.description, 'member'),
    },
    comments,
    writable: requestWritable(post.sectionId),
  };
}

// ---- What's new ------------------------------------------------------------------------

/**
 * What's new for a role: the changelog and the roadmap lanes, each kept to
 * updates tagged for this role or both (`forRole`, the Help articles' rule).
 * One with the other role's tag only, or no role tag, is left out.
 */
export async function getWhatsNew(role: HelpRole): Promise<WhatsNew> {
  const roadmapQuery = { tab: BOARDS.roadmap.slug, orderBy: 'order', direction: 'asc' } as const;
  const [changelog, roadmapAll, roadmapMine] = await Promise.all([
    forRole(role, (tagId) =>
      listPosts(
        {
          tab: BOARDS.changelog.slug,
          tagId,
          orderBy: 'latest_status_change',
          direction: 'desc',
          maxPages: 1,
        },
        WHATS_NEW_CACHE,
      ),
    ),
    // The whole roadmap keeps the team's order; the role's lists say which items show.
    listPosts(roadmapQuery, WHATS_NEW_CACHE),
    forRole(role, (tagId) => listPosts({ ...roadmapQuery, tagId }, WHATS_NEW_CACHE)),
  ]);
  const mine = new Set(roadmapMine.map((p) => p.key));
  const roadmap = roadmapAll.filter((p) => mine.has(p.key));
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
        tagTone: WHATS_NEW_TAG_TONE[tag],
        date: shipped(p),
      };
    });
  const lanes = ROADMAP_LANES.map(({ id, label, tone }) => {
    let posts = roadmap.filter((p) => shown(p) && roadmapLane(p.statusId) === id);
    if (id === 'shipped')
      posts = posts.sort((a, b) => time(shipped(b)) - time(shipped(a))).slice(0, SHIPPED_RECENTLY);
    return {
      id,
      label,
      tone,
      items: posts.map((p) => ({ key: p.key, title: p.title, summary: excerpt(p) })),
    };
  });
  return { updates, lanes };
}

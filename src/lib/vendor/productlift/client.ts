import 'server-only';

/**
 * ProductLift's REST API (https://www.productlift.dev/openapi.json), read
 * only, on the server only: the key is a portal admin key that can write, so
 * it never reaches a browser. Every read goes through Next's shared Data
 * Cache with a revalidate window and a tag (help / requests / whats-new), so
 * members' page views don't spend the portal's per-minute request limit
 * (60 a minute in ProductLift's own docs; 429 + Retry-After past it).
 */

export const DEFAULT_BASE_URL = 'https://edufurther.productlift.dev/api/v1';

/** A read that takes longer is a failure: the page shows its error state. */
export const PRODUCTLIFT_TIMEOUT_MS = 8000;

export type ProductLiftErrorKind =
  | 'not_configured'
  | 'not_found'
  | 'rate_limited'
  | 'upstream'
  | 'network'
  /** A write ProductLift refused (422): already voted, not voteable, invalid. */
  | 'rejected';

export class ProductLiftError extends Error {
  constructor(
    readonly kind: ProductLiftErrorKind,
    readonly status?: number,
    /** Seconds, from Retry-After on a 429. */
    readonly retryAfter?: number,
    /** ProductLift's message on a refused write: for our own checks, never shown or logged. */
    readonly detail?: string,
  ) {
    super(`ProductLift ${kind}${status ? ` (${status})` : ''}`);
    this.name = 'ProductLiftError';
  }
}

/** The cache tags; a revalidateTag on one refreshes every read that carries it. */
export type CacheTag =
  | 'help'
  | 'requests'
  | 'whats-new'
  /** One request's voters, refreshed alone when a member votes on it. */
  | `votes:${string}`
  /** One member's ProductLift user, by email. */
  | `member:${string}`;

export type ReadCache = { revalidate: number; tags: CacheTag[] };

function apiKey(): string | null {
  const key = process.env.PRODUCTLIFT_API_KEY?.trim();
  return key ? key : null;
}

export function productLiftConfigured(): boolean {
  return apiKey() !== null;
}

/** https only: the key never goes anywhere in the clear. */
function baseUrl(): string {
  const v = process.env.PRODUCTLIFT_BASE_URL?.trim().replace(/\/+$/, '');
  return v && /^https:\/\/[^/?#\s]+(\/[^?#\s]*)?$/.test(v) ? v : DEFAULT_BASE_URL;
}

type Query = Record<string, string | number | undefined>;

function buildUrl(path: string, query: Query = {}): string {
  const url = new URL(`${baseUrl()}${path}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }
  return url.toString();
}

/**
 * One GET. Throws ProductLiftError: `not_configured` without a key (checked
 * before any request), `not_found` on a 404, `rate_limited` on a 429, and
 * `upstream`/`network` for the rest. The key is never in an error or a log.
 */
export async function plGet<T>(path: string, query: Query, cache: ReadCache): Promise<T> {
  const key = apiKey();
  if (!key) throw new ProductLiftError('not_configured');
  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      next: { revalidate: cache.revalidate, tags: cache.tags },
      signal: AbortSignal.timeout(PRODUCTLIFT_TIMEOUT_MS),
    });
  } catch {
    throw new ProductLiftError('network');
  }
  if (res.status === 404) throw new ProductLiftError('not_found', 404);
  if (res.status === 429) {
    const after = Number(res.headers.get('retry-after'));
    throw new ProductLiftError('rate_limited', 429, Number.isFinite(after) ? after : undefined);
  }
  if (!res.ok) throw new ProductLiftError('upstream', res.status);
  try {
    return (await res.json()) as T;
  } catch {
    throw new ProductLiftError('upstream', res.status);
  }
}

/**
 * One write (POST, PUT, PATCH, DELETE), never cached: JSON, or multipart form data
 * where ProductLift asks for it (POST /posts). Errors as `plGet`, plus
 * `rejected` for a 422, with ProductLift's message kept on `detail`.
 */
export async function plSend<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: Record<string, unknown> | FormData,
): Promise<T> {
  const key = apiKey();
  if (!key) throw new ProductLiftError('not_configured');
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(buildUrl(path), {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        ...(body && !form ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(PRODUCTLIFT_TIMEOUT_MS),
    });
  } catch {
    throw new ProductLiftError('network');
  }
  if (res.status === 404) throw new ProductLiftError('not_found', 404);
  if (res.status === 429) {
    const after = Number(res.headers.get('retry-after'));
    throw new ProductLiftError('rate_limited', 429, Number.isFinite(after) ? after : undefined);
  }
  if (res.status === 422) {
    const detail = await res
      .json()
      .then((b: unknown) => str(obj(b).message))
      .catch(() => '');
    throw new ProductLiftError('rejected', 422, undefined, detail);
  }
  if (!res.ok) throw new ProductLiftError('upstream', res.status);
  // DELETE answers `[]` or nothing.
  return (await res.json().catch(() => ({}))) as T;
}

// ---- What we read from ProductLift, parsed defensively ----------------------

/** A post as we use it, from a list or GET /posts/{key}. */
export type PlPost = {
  key: string;
  title: string;
  /** HTML. */
  description: string;
  /** HTML, the changelog's own text when there is one. */
  descriptionChangelog: string;
  votes: number;
  /**
   * ProductLift's comments_count: it can stay 0 after a comment is posted
   * (staging, 2026-12-11), so it is a floor, never the whole count.
   */
  comments: number;
  views: number;
  statusId: number | null;
  tabId: number | null;
  sectionId: number | null;
  categoryIds: number[];
  /** Tag ids. Only GET /posts/{key} carries them. */
  tags: string[];
  /** Lists may leave it out: treated as published (see `isPublished`). */
  published: boolean | null;
  moderation: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  statusChangedAt: string | null;
};

export type PlSection = {
  id: number;
  tabId: number | null;
  title: string;
  description: string;
  hidden: boolean;
};

export type PlComment = {
  id: string;
  /** HTML or text, as ProductLift stores it. */
  comment: string;
  authorName: string;
  authorRole: string | null;
  moderation: string | null;
  parentId: string | null;
  createdAt: string | null;
};

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const strOrNull = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const bool = (v: unknown): boolean | null =>
  v === true || v === 1 || v === '1' ? true : v === false || v === 0 || v === '0' ? false : null;

export function toPost(raw: unknown): PlPost | null {
  const r = obj(raw);
  const key = str(r.id) || str(r.portal_post_key);
  if (!key) return null;
  const status = obj(r.status);
  const tags = Array.isArray(r.tags)
    ? r.tags.map((t) => (typeof t === 'string' ? t : str(obj(t).id))).filter(Boolean)
    : [];
  const categoryIds = Array.isArray(r.categories)
    ? r.categories.map((c) => numOrNull(obj(c).id)).filter((n): n is number => n !== null)
    : [];
  return {
    key,
    title: str(r.title),
    description: str(r.description),
    descriptionChangelog: str(r.description_changelog),
    // Not description_short: that is the description cut at ~150 characters
    // with "..." added, not a summary (help.ts `excerpt` makes ours).
    votes: num(r.votes_count),
    comments: num(r.comments_count),
    views: num(r.views_count),
    statusId: numOrNull(status.id) ?? numOrNull(r.status_id),
    tabId: numOrNull(r.tab_id) ?? numOrNull(status.tab_id),
    sectionId: numOrNull(r.section_id),
    categoryIds,
    tags,
    published: bool(r.is_published),
    moderation: strOrNull(r.moderation_status),
    createdAt: strOrNull(r.created_at),
    updatedAt: strOrNull(r.updated_at),
    statusChangedAt: strOrNull(r.latest_status_change_at),
  };
}

function toSection(raw: unknown): PlSection | null {
  const r = obj(raw);
  const id = numOrNull(r.id);
  if (id === null) return null;
  return {
    id,
    tabId: numOrNull(r.tab_id),
    title: str(r.title),
    description: str(r.description),
    hidden: r.is_hidden_for_users === true || r.is_hidden_for_users === 1,
  };
}

export function toComment(raw: unknown): PlComment | null {
  const r = obj(raw);
  const id = str(r.id) || (numOrNull(r.id) !== null ? String(r.id) : '');
  if (!id) return null;
  const author = obj(r.author);
  return {
    id,
    comment: str(r.formatted_comment) || str(r.comment),
    authorName: str(author.name),
    authorRole: strOrNull(author.role),
    moderation: strOrNull(r.moderation_status),
    parentId: r.parent_id === null || r.parent_id === undefined ? null : String(r.parent_id),
    createdAt: strOrNull(r.created_at),
  };
}

const parseList = <T>(body: unknown, parse: (raw: unknown) => T | null): T[] => {
  const data = obj(body).data;
  const rows = Array.isArray(data) ? data : data && typeof data === 'object' ? [data] : [];
  return rows.map(parse).filter((x): x is T => x !== null);
};

// ---- Reads -------------------------------------------------------------------

export type ListPostsQuery = {
  /** Board slug (BOARDS[...].slug). */
  tab: string;
  section?: number;
  tagId?: string;
  orderBy?: 'votes_count' | 'created_at' | 'title' | 'latest_status_change' | 'order';
  direction?: 'asc' | 'desc';
  /** Fewer pages than MAX_PAGES, when the first ones are all a page shows. */
  maxPages?: number;
};

/** The most pages one list reads: 500 posts, at 100 a page. */
export const MAX_PAGES = 5;
const PAGE = 100;

/**
 * Every page of a list, up to `maxPages`: `limit`/`skip`, while the answer
 * says `hasMore`. Comments and sections document no paging and answer whole,
 * so for them this is one read; should they ever page, nothing is cut off.
 * Rows are kept once by `id`, in case an endpoint ignores `skip`.
 */
async function readAll<T>(
  path: string,
  query: Query,
  parse: (raw: unknown) => T | null,
  id: (row: T) => string,
  cache: ReadCache,
  maxPages = MAX_PAGES,
): Promise<T[]> {
  const out = new Map<string, T>();
  for (let page = 0; page < Math.min(maxPages, MAX_PAGES); page++) {
    const body = await plGet<Obj>(path, { ...query, limit: PAGE, skip: page * PAGE }, cache);
    const rows = parseList(body, parse);
    const before = out.size;
    for (const row of rows) if (!out.has(id(row))) out.set(id(row), row);
    if (obj(body).hasMore !== true || out.size === before) break;
  }
  return [...out.values()];
}

/** GET /posts, every page up to MAX_PAGES. */
export function listPosts(q: ListPostsQuery, cache: ReadCache): Promise<PlPost[]> {
  const query = {
    tab: q.tab,
    section: q.section,
    tag_id: q.tagId,
    order_by: q.orderBy,
    order_direction: q.direction,
  };
  return readAll('/posts', query, toPost, (p) => p.key, cache, q.maxPages);
}

/** GET /posts/{key}. The key goes in the path, so only ProductLift's key shape passes. */
export async function getPost(key: string, cache: ReadCache): Promise<PlPost> {
  if (!isPostKey(key)) throw new ProductLiftError('not_found', 404);
  const body = await plGet<Obj>(`/posts/${encodeURIComponent(key)}`, {}, cache);
  const post = toPost(obj(body).data);
  if (!post) throw new ProductLiftError('not_found', 404);
  return post;
}

/** ProductLift post keys are short base62 strings ("m2Arlv"). */
export function isPostKey(key: string): boolean {
  return /^[A-Za-z0-9]{1,32}$/.test(key);
}

/** GET /posts/search: keys and titles only, in ProductLift's relevance order. */
export async function searchPosts(
  q: { query: string; tabId: number; limit: number },
  cache: ReadCache,
): Promise<string[]> {
  const body = await plGet<Obj>(
    '/posts/search',
    { q: q.query, tab_id: q.tabId, limit: q.limit },
    cache,
  );
  const data = obj(body).data;
  return (Array.isArray(data) ? data : [])
    .map((r) => str(obj(r).portal_post_key) || str(obj(r).id))
    .filter(Boolean);
}

/** GET /posts/{key}/comments, replies included (parent_id). */
export async function listComments(key: string, cache: ReadCache): Promise<PlComment[]> {
  if (!isPostKey(key)) throw new ProductLiftError('not_found', 404);
  return readAll(`/posts/${encodeURIComponent(key)}/comments`, {}, toComment, (c) => c.id, cache);
}

/** GET /tags (every page): every tag on the portal, lower-cased name → id. */
export async function listTags(cache: ReadCache): Promise<Map<string, string>> {
  const toTag = (raw: unknown) => {
    const r = obj(raw);
    const [id, name] = [str(r.id), (str(r.tag) || str(r.name)).trim().toLowerCase()];
    return id && name ? { id, name } : null;
  };
  const rows = await readAll('/tags', {}, toTag, (t) => t.id, cache);
  const out = new Map<string, string>();
  for (const { id, name } of rows) if (!out.has(name)) out.set(name, id);
  return out;
}

/** GET /sections?tab_id= */
export function listSections(tabId: number, cache: ReadCache): Promise<PlSection[]> {
  return readAll('/sections', { tab_id: tabId }, toSection, (s) => String(s.id), cache);
}

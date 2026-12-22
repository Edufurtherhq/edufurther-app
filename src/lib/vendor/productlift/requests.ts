import 'server-only';
import { revalidateTag } from 'next/cache';
import type {
  FeatureRequest,
  FeatureRequestComment,
  FeatureRequestSimilar,
  FeatureRequestVote,
  FeatureRequestVotes,
} from '@/types/help';
import {
  ProductLiftError,
  getPost,
  isPostKey,
  plGet,
  plSend,
  searchPosts,
  toComment,
  toPost,
  type ReadCache,
} from './client';
import type { RequestArea, RequestType } from '@/lib/config/help';
import type { HelpRole } from '@/types/help';
import {
  BOARDS,
  REQUEST_STATUS_LABEL,
  REQUEST_STATUS_TONE,
  REQUEST_TYPE_TAG,
  ROLE_TAGS,
  ROLE_TAG_NAMES,
  areaCategoryId,
  newRequestSectionId,
  requestWritable,
} from './config';
import {
  REQUESTS_CACHE,
  SEARCH_FETCH,
  getFeatureRequests,
  requestForRole,
  requestTypeTags,
  memberShortName,
} from './help';
import { asMember, memberKey, type Member } from './member';
import { memberText, textToHtml, toPlainText } from './sanitize';
import { recordCommentCount, recordVote, votedFor } from '../runtimeCache';

/**
 * Feature requests, written as the member (votes, comments, new requests),
 * and the member's own votes. Every write keeps to the staging rule
 * (config.requestWritable): outside production only the hidden "Staging
 * test" section, in production never it. ProductLift sends no email for any
 * of them: comments are `silent`, users are made without an invite.
 */

/** Feedback board status a new request starts in (config: help build plan, 2026-12-10). */
const GATHERING_VOTES = 33667;

/** What a member may type (ProductLift: title 2–180, comment 3–6000). */
export const TITLE_MIN = 2;
export const TITLE_MAX = 180;
export const DETAILS_MAX = 2000;
export const COMMENT_MIN = 3;
export const COMMENT_MAX = 2000;

/** Daily limits per member (help build plan). Votes have none: they're idempotent. */
export const DAILY_LIMITS = { request: 5, comment: 30 } as const;

/** Similar requests shown under the title as it's typed (Feature requests.dc.html: 2, from 3 letters). */
export const SIMILAR_LIMIT = 2;
export const SIMILAR_MIN = 3;

/**
 * A request's voter list: shared by every member, its own tag, refreshed
 * alone when a member votes on it. Read only for a request's own page, so
 * ProductLift sees at most one read per request opened per 10 minutes.
 */
const VOTERS_TTL = 600;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});

/** Read-your-own-write: the next read of these goes to ProductLift. */
function refresh(...tags: string[]) {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}

/**
 * A request a member may write to here: one their role sees (requestForRole:
 * Feedback or Roadmap, tagged for the role or both, the staging rule), else not
 * found, so nothing says it exists elsewhere.
 */
async function writableRequest(key: string, role: HelpRole) {
  if (!isPostKey(key)) throw new ProductLiftError('not_found', 404);
  const post = await getPost(key, REQUESTS_CACHE);
  if (!requestForRole(post, role) || !requestWritable(post.sectionId))
    throw new ProductLiftError('not_found', 404);
  return post;
}

async function voters(key: string): Promise<string[]> {
  const body = await plGet<Obj>(
    `/posts/${encodeURIComponent(key)}/votes`,
    {},
    {
      revalidate: VOTERS_TTL,
      tags: [`votes:${key}`],
    },
  );
  const rows = obj(body).data;
  return (Array.isArray(rows) ? rows : [])
    .map((r) => obj(obj(r).voter).id)
    .filter((id): id is string => typeof id === 'string');
}

/**
 * The requests this member voted for, for the list: what our own vote writes
 * recorded (runtimeCache), with no ProductLift call at all. ProductLift has
 * no "votes by user" read, and a voter list per row would spend its
 * 60-a-minute limit on every list load. A vote the record lost (a dropped
 * cache, a vote cast on the portal) shows on the request's own page, which
 * checks it (`votedOn`) and records it again.
 */
export async function myVotes(member: Member): Promise<FeatureRequestVotes> {
  return { keys: (await votedFor(member.id)) ?? [] };
}

/**
 * Whether this member voted for one request: its voter list (one read,
 * shared and cached), and the record put right if it had drifted. A member
 * with no ProductLift user, or a request with no votes, costs nothing.
 */
export async function votedOn(
  member: Member,
  requestKey: string,
  role: HelpRole,
): Promise<FeatureRequestVote> {
  const post = await writableRequest(requestKey, role);
  const recorded = ((await votedFor(member.id)) ?? []).includes(requestKey);
  const user = post.votes > 0 ? await memberKey(member, false) : null;
  const voted = user ? (await voters(requestKey)).includes(user) : false;
  if (voted !== recorded) await recordVote(member.id, requestKey, voted);
  return { key: requestKey, voted };
}

/** A vote, cast or taken back. Idempotent: voting twice, or unvoting never, is fine. */
export async function setVote(
  member: Member,
  requestKey: string,
  voted: boolean,
  role: HelpRole,
): Promise<FeatureRequestVote> {
  await writableRequest(requestKey, role);
  await asMember(member, (user) => vote(user, requestKey, voted));
  await recordVote(member.id, requestKey, voted);
  return { key: requestKey, voted };
}

async function vote(user: string, requestKey: string, voted: boolean) {
  const path = `/posts/${encodeURIComponent(requestKey)}/votes/${encodeURIComponent(user)}`;
  try {
    await plSend(voted ? 'POST' : 'DELETE', path);
  } catch (e) {
    // "User has already voted" / "User has not voted yet": already where it should be.
    const already = /already voted|not voted/i;
    if (!(e instanceof ProductLiftError && e.kind === 'rejected' && already.test(e.detail ?? '')))
      throw e;
  }
  refresh(`votes:${requestKey}`, 'requests');
}

/** A comment as the member. Plain text in, escaped HTML to ProductLift. */
export async function addComment(
  member: Member,
  requestKey: string,
  text: string,
  role: HelpRole,
): Promise<FeatureRequestComment> {
  await writableRequest(requestKey, role);
  const body = await asMember(member, (user) =>
    plSend<Obj>('POST', `/posts/${encodeURIComponent(requestKey)}/comments`, {
      user_id: user,
      comment: textToHtml(text),
      // No ProductLift email about it (owner, 2026-12-10).
      silent: true,
    }),
  );
  refresh('requests');
  const c = toComment(obj(body).data);
  // One more on the count its page recorded (none recorded: the page counts it next).
  if (!c?.moderation || c.moderation === 'approved')
    await recordCommentCount(requestKey, (n) => (n === undefined ? undefined : n + 1));
  return {
    id: c?.id ?? `new-${Date.now()}`,
    author: memberShortName(c?.authorName || (await member.name()) || ''),
    team: false,
    body: c ? toPlainText(c.comment) || text : text,
    createdAt: c?.createdAt ?? new Date().toISOString(),
    parentId: null,
  };
}

/** A read straight after a write: never from the cache. */
const FRESH: ReadCache = { revalidate: 0, tags: ['requests'] };

/** What a member sends with a new request: the route has checked type and area for the role. */
export type NewRequest = {
  title: string;
  details: string;
  type: RequestType;
  area: RequestArea;
  role: HelpRole;
};

/**
 * The role tag and the type tag on a new request. ProductLift's spec says
 * PATCH takes tag names; its MCP notes say ids. Names go first, ids if the
 * post, read back, doesn't carry the role tag, and a request still without
 * it is deleted: untagged, nobody would ever see it.
 */
async function tagRequest(key: string, role: HelpRole, type: RequestType) {
  const roleTag = { id: ROLE_TAGS[role], name: ROLE_TAG_NAMES[role] };
  const typeId = (await requestTypeTags().catch(() => new Map<RequestType, string>())).get(type);
  const tags = typeId ? [roleTag, { id: typeId, name: REQUEST_TYPE_TAG[type] }] : [roleTag];
  const path = `/posts/${encodeURIComponent(key)}`;
  // Read back, never trusted from PATCH's own answer, whatever shape that has.
  const tagged = async (values: string[]) => {
    const sent = await plSend('PATCH', path, { tags: values }).then(
      () => true,
      () => false,
    );
    if (!sent) return false;
    const post = await getPost(key, FRESH).catch(() => null);
    return !!post?.tags.includes(roleTag.id);
  };
  if ((await tagged(tags.map((t) => t.name))) || (await tagged(tags.map((t) => t.id)))) return;
  await plSend('DELETE', path).catch(() => undefined);
  throw new ProductLiftError('upstream');
}

/**
 * A new request on the Feedback board, as the member, with their vote: its
 * area as its category (a post has one), its type and the author's role as
 * tags. Outside production it goes in the staging section; in production, in
 * none.
 */
export async function createRequest(
  member: Member,
  { title, details, type, area, role }: NewRequest,
): Promise<FeatureRequest & { pending: boolean; voted: boolean }> {
  const section = newRequestSectionId();
  const { user, body } = await asMember(member, async (user) => {
    const form = new FormData();
    form.set('title', title);
    if (details) form.set('description', textToHtml(details));
    form.set('status_id', String(GATHERING_VOTES));
    form.set('category_id', String(areaCategoryId(area)));
    form.set('user_id', user);
    if (section !== null) form.set('section_id', String(section));
    return { user, body: await plSend<Obj>('POST', '/posts', form) };
  });
  const post = toPost(obj(body).data);
  if (!post) throw new ProductLiftError('upstream');
  await tagRequest(post.key, role, type);
  refresh('requests');
  // Its author's vote, as on the portal. The request is made: a failed vote
  // doesn't undo that, but it isn't counted or shown as theirs either.
  const voted = await vote(user, post.key, true).then(
    () => recordVote(member.id, post.key, true).then(() => true),
    () => false,
  );
  return {
    key: post.key,
    title: post.title || title,
    excerpt: details,
    status: 'review',
    statusLabel: REQUEST_STATUS_LABEL.review,
    statusTone: REQUEST_STATUS_TONE.review,
    type,
    category: area,
    votes: voted ? Math.max(post.votes, 1) : post.votes,
    voted,
    comments: 0,
    createdAt: post.createdAt ?? new Date().toISOString(),
    // Held for the team's check first: it shows once approved.
    pending: !!post.moderation && post.moderation !== 'approved',
  };
}

/** Requests like this title, from those this role sees, ProductLift's relevance order. */
export async function similarRequests(
  query: string,
  role: HelpRole,
): Promise<FeatureRequestSimilar> {
  const [keys, { requests }] = await Promise.all([
    // One page of matches, as Help search: the hidden and staging ones drop out after.
    searchPosts({ query, tabId: BOARDS.requests.id, limit: SEARCH_FETCH }, REQUESTS_CACHE),
    getFeatureRequests('top', role),
  ]);
  const byKey = new Map(requests.map((r) => [r.key, r]));
  const found = keys.flatMap((k) => {
    const r = byKey.get(k);
    return r ? [r] : [];
  });
  return { query, requests: found.slice(0, SIMILAR_LIMIT) };
}

/** A member's typed title, details and comment, cleaned (sanitize.memberText). */
export const cleanTitle = (raw: unknown) => memberText(raw, TITLE_MAX, true);
export const cleanDetails = (raw: unknown) => memberText(raw, DETAILS_MAX);
export const cleanComment = (raw: unknown) => memberText(raw, COMMENT_MAX);

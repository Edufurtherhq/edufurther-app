import { BOARDS, ROLE_TAGS, STAGING_TEST_SECTION_ID } from '../config';

/**
 * Tests only: a ProductLift portal in memory behind a fetch mock, shaped like
 * the real API (openapi.json, and GET /posts/{key} as the portal answered on
 * 2026-12-10). Lists leave tags out, as the real ones do.
 */

export type FakePost = {
  id: string;
  title: string;
  description?: string;
  description_short?: string;
  description_changelog?: string;
  tab_id: number;
  section_id?: number | null;
  status_id?: number;
  tags?: string[];
  categories?: number[];
  is_published?: boolean;
  moderation_status?: string | null;
  votes_count?: number;
  comments_count?: number;
  views_count?: number;
  created_at?: string;
  latest_status_change_at?: string;
};

export type FakeComment = {
  id: string;
  comment: string;
  author: { name: string; role: string };
  moderation_status?: string | null;
  parent_id?: string | null;
  created_at?: string;
};

export const TAB_SLUGS: Record<string, number> = Object.fromEntries(
  Object.values(BOARDS).map((b) => [b.slug, b.id]),
);

function full(p: FakePost) {
  return {
    id: p.id,
    title: p.title,
    description: p.description ?? `<p>${p.title}</p>`,
    description_short: p.description_short ?? p.title,
    description_changelog: p.description_changelog ?? '',
    votes_count: p.votes_count ?? 0,
    comments_count: p.comments_count ?? 0,
    views_count: p.views_count ?? 0,
    created_at: p.created_at ?? '2026-12-01T10:00:00.000000Z',
    updated_at: p.created_at ?? '2026-12-01T10:00:00.000000Z',
    latest_status_change_at: p.latest_status_change_at ?? p.created_at ?? null,
    status: { id: p.status_id ?? 0, name: 'ProductLift name', tab_id: p.tab_id },
    section_id: p.section_id ?? null,
    categories: (p.categories ?? []).map((id) => ({ id, name: 'Category' })),
    tags: (p.tags ?? []).map((id) => ({ id, name: 'tag' })),
    is_published: p.is_published ?? true,
    moderation_status: p.moderation_status === undefined ? 'approved' : p.moderation_status,
    tab_id: p.tab_id,
  };
}

/** What a list row carries: no tags (the real lists don't return them). */
function listRow(p: FakePost) {
  const { tags: _tags, ...rest } = full(p);
  return rest;
}

export type Portal = {
  sections: { id: number; tab_id: number; title: string; description?: string; hidden?: boolean }[];
  posts: FakePost[];
  comments: Record<string, FakeComment[]>;
  /** Answer every request with this status instead. */
  failWith?: { status: number; headers?: Record<string, string> };
};

export function makePortal(over: Partial<Portal> = {}): Portal {
  return { sections: [], posts: [], comments: {}, ...over };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

/** A fetch that answers from the portal; `calls` records every URL and init it got. */
export function portalFetch(portal: Portal) {
  const calls: { url: URL; init: RequestInit | undefined }[] = [];
  const fn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input.toString());
    calls.push({ url, init });
    if (portal.failWith)
      return json({ message: 'nope' }, portal.failWith.status, portal.failWith.headers);
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const q = url.searchParams;
    if (path === '/sections') {
      const tab = Number(q.get('tab_id'));
      return json({
        data: portal.sections
          .filter((s) => s.tab_id === tab)
          .map((s) => ({
            id: s.id,
            tab_id: s.tab_id,
            title: s.title,
            description: s.description ?? null,
            is_hidden_for_users: s.hidden ?? false,
          })),
      });
    }
    if (path === '/posts') {
      const tab = TAB_SLUGS[q.get('tab') ?? ''];
      const section = q.get('section');
      const tag = q.get('tag_id');
      const limit = Number(q.get('limit') ?? 10);
      const skip = Number(q.get('skip') ?? 0);
      const rows = portal.posts.filter(
        (p) =>
          p.tab_id === tab &&
          (section === null || String(p.section_id) === section) &&
          (tag === null || (p.tags ?? []).includes(tag)),
      );
      const page = rows.slice(skip, skip + limit);
      return json({
        data: page.map(listRow),
        hasMore: skip + limit < rows.length,
        total: rows.length,
        skip,
        limit,
      });
    }
    if (path === '/posts/search') {
      const term = (q.get('q') ?? '').toLowerCase();
      const tab = Number(q.get('tab_id'));
      const rows = portal.posts.filter(
        (p) => p.tab_id === tab && p.title.toLowerCase().includes(term),
      );
      return json({
        data: rows.map((p) => ({ portal_post_key: p.id, title: p.title, votes_count: 0 })),
        total: rows.length,
        hasMore: false,
      });
    }
    const comments = /^\/posts\/([^/]+)\/comments$/.exec(path);
    if (comments) return json({ data: portal.comments[comments[1]!] ?? [] });
    const one = /^\/posts\/([^/]+)$/.exec(path);
    if (one) {
      const p = portal.posts.find((x) => x.id === one[1]);
      return p ? json({ data: full(p) }) : json({ message: 'Not found' }, 404);
    }
    return json({ message: 'Unknown path' }, 404);
  });
  return { fn, calls };
}

// ---- A small portal with one of everything -----------------------------------------

export const HELP = BOARDS.help.id;
export const FEEDBACK = BOARDS.requests.id;
export const ROADMAP = BOARDS.roadmap.id;
export const CHANGELOG = BOARDS.changelog.id;
export { ROLE_TAGS, STAGING_TEST_SECTION_ID };

export function samplePortal(): Portal {
  return makePortal({
    sections: [
      { id: 26321, tab_id: HELP, title: 'Getting started', description: 'Sign up and sign in.' },
      { id: 26325, tab_id: HELP, title: 'Finding a mentor', description: 'Explore.' },
      { id: 26326, tab_id: HELP, title: 'Session types', description: 'Your sessions.' },
      { id: 26330, tab_id: HELP, title: 'Sessions', description: 'Joining.', hidden: true },
      { id: 99999, tab_id: HELP, title: 'Not in our config', description: '' },
      { id: STAGING_TEST_SECTION_ID, tab_id: FEEDBACK, title: 'Staging test', hidden: true },
    ],
    posts: [
      // Help: one per role tag, a draft, an untagged one, one in a hidden section.
      {
        id: 'aBoth1',
        title: 'Sign in with an email code',
        tab_id: HELP,
        section_id: 26321,
        tags: [ROLE_TAGS.both],
        views_count: 40,
        description:
          '<h1>Sign in</h1><p>Type the code.</p><p>https://stream.mux.com/AbCdEfGhIj0123456789</p><script>alert(1)</script>',
      },
      {
        id: 'aMentee1',
        title: 'Filters on Explore',
        tab_id: HELP,
        section_id: 26325,
        tags: [ROLE_TAGS.mentee],
      },
      {
        id: 'aMentor1',
        title: 'Create a session type',
        tab_id: HELP,
        section_id: 26326,
        tags: [ROLE_TAGS.mentor],
      },
      {
        id: 'aDraft1',
        title: 'Install the app',
        tab_id: HELP,
        section_id: 26321,
        tags: [ROLE_TAGS.both],
        is_published: false,
      },
      { id: 'aUntag1', title: 'Untagged sign in', tab_id: HELP, section_id: 26321 },
      {
        id: 'aHidden1',
        title: 'Join a session',
        tab_id: HELP,
        section_id: 26330,
        tags: [ROLE_TAGS.both],
      },
      // Feature requests: real ones, a staging one, one held for moderation, roadmap items.
      {
        id: 'rReal1',
        title: 'WhatsApp reminders',
        tab_id: FEEDBACK,
        status_id: 33667,
        categories: [20559],
        votes_count: 41,
        created_at: '2026-11-12T10:00:00.000000Z',
      },
      {
        id: 'rReal2',
        title: 'Dark mode',
        tab_id: FEEDBACK,
        status_id: 33668,
        categories: [20561],
        votes_count: 17,
        created_at: '2026-11-19T10:00:00.000000Z',
      },
      {
        id: 'rStage1',
        title: 'Staging test request',
        tab_id: FEEDBACK,
        section_id: STAGING_TEST_SECTION_ID,
        status_id: 33667,
        categories: [20558],
        votes_count: 2,
        created_at: '2026-12-09T10:00:00.000000Z',
      },
      {
        id: 'rStage2',
        title: 'Older staging request',
        tab_id: FEEDBACK,
        section_id: STAGING_TEST_SECTION_ID,
        status_id: 33667,
        votes_count: 5,
        created_at: '2026-12-01T10:00:00.000000Z',
      },
      {
        id: 'rHeld1',
        title: 'Pending moderation',
        tab_id: FEEDBACK,
        moderation_status: 'pending',
      },
      {
        id: 'mPlan1',
        title: 'Saved CV for bookings',
        tab_id: ROADMAP,
        status_id: 34189,
        votes_count: 22,
        created_at: '2026-11-08T10:00:00.000000Z',
      },
      { id: 'mDoing1', title: 'Support chat', tab_id: ROADMAP, status_id: 34190 },
      { id: 'mReview1', title: 'Help centre', tab_id: ROADMAP, status_id: 34191 },
      ...[1, 2, 3, 4, 5, 6].map((n) => ({
        id: `mDone${n}`,
        title: `Shipped ${n}`,
        tab_id: ROADMAP,
        status_id: 34192,
        latest_status_change_at: `2026-11-0${n}T10:00:00.000000Z`,
      })),
      // Changelog.
      {
        id: 'cAdd1',
        title: 'Unread chats on Messages',
        tab_id: CHANGELOG,
        status_id: 34285,
        description_changelog: '<p>The badge counts chats &amp; more.</p>',
        latest_status_change_at: '2026-12-03T10:00:00.000000Z',
      },
      {
        id: 'cFix1',
        title: 'Times in your time zone',
        tab_id: CHANGELOG,
        status_id: 34286,
        latest_status_change_at: '2026-11-21T10:00:00.000000Z',
      },
      {
        id: 'cImp1',
        title: 'Faster pages',
        tab_id: CHANGELOG,
        status_id: 34287,
        latest_status_change_at: '2026-12-01T10:00:00.000000Z',
      },
      {
        id: 'cDraft1',
        title: 'Not out yet',
        tab_id: CHANGELOG,
        status_id: 34285,
        is_published: false,
        latest_status_change_at: '2026-12-09T10:00:00.000000Z',
      },
    ],
    comments: {
      rReal1: [
        {
          id: '2',
          comment: '<p>Thanks, everyone. We&#039;ve moved this to Planned.</p>',
          author: { name: 'Edufurther', role: 'admin' },
          created_at: '2026-11-14T10:00:00.000000Z',
        },
        {
          id: '1',
          comment: '<p>I miss emails <b>sometimes</b>.</p><script>alert(1)</script>',
          author: { name: 'Kemi Okafor', role: 'member' },
          created_at: '2026-11-10T10:00:00.000000Z',
        },
        {
          id: '3',
          comment: 'spam',
          author: { name: 'Spammer', role: 'member' },
          moderation_status: 'rejected',
          created_at: '2026-11-15T10:00:00.000000Z',
        },
      ],
      rStage1: [
        {
          id: '9',
          comment: 'Staging comment',
          author: { name: 'Tester', role: 'member' },
          created_at: '2026-12-09T11:00:00.000000Z',
        },
      ],
    },
  });
}

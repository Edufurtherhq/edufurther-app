import { BOARDS, ROLE_TAGS, STAGING_TEST_SECTION_ID } from '../config';

/**
 * Tests only: a ProductLift portal in memory behind a fetch mock, shaped like
 * the real API (openapi.json, and GET /posts/{key} as the portal answered on
 * 2026-12-10). Lists leave tags out, as the real ones do.
 */

export type FakePost = {
  id: string;
  title: string;
  tab_id: number;
  description?: string;
  description_changelog?: string;
  section_id?: number | null;
  status_id?: number;
  tags?: string[];
  categories?: number[];
  /** null: the field left out, as a list might. */
  is_published?: boolean | null;
  moderation_status?: string | null;
  votes_count?: number;
  /** ProductLift's own count: it can stay 0 with comments posted (staging, 2026-12-11). */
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
  created_at?: string;
};

type Section = {
  id: number;
  tab_id: number;
  title: string;
  description?: string;
  hidden?: boolean;
};

export type Portal = {
  sections: Section[];
  posts: FakePost[];
  comments: Record<string, FakeComment[]>;
  /** Answer every request with this status instead. */
  failWith?: { status: number; headers?: Record<string, string> };
  /** Lists return tags too (the real ones do not), and ignore `tag_id`. */
  listTags?: boolean;
  /** GET /tags: id → name, as ProductLift stores it (lower case). */
  tags?: Record<string, string>;
};

const TAB_SLUGS: Record<string, number> = Object.fromEntries(
  Object.values(BOARDS).map((b) => [b.slug, b.id]),
);
const DEFAULT_DAY = '2026-12-01T10:00:00.000000Z';

/**
 * What ProductLift sends as description_short: the description's text cut at
 * about 150 characters with "..." added (staging, 2026-12-11), not a summary.
 */
export const descriptionShort = (html: string) =>
  `${html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 150)}...`;

function full(p: FakePost) {
  const description = p.description ?? `<p>${p.title}</p>`;
  return {
    ...p,
    description,
    description_short: descriptionShort(description),
    comments_count: p.comments_count ?? 0,
    created_at: p.created_at ?? DEFAULT_DAY,
    latest_status_change_at: p.latest_status_change_at ?? p.created_at ?? null,
    status: { id: p.status_id ?? 0, name: 'ProductLift name', tab_id: p.tab_id },
    categories: (p.categories ?? []).map((id) => ({ id, name: 'Category' })),
    tags: (p.tags ?? []).map((id) => ({ id, name: 'tag' })),
    is_published: p.is_published === null ? undefined : (p.is_published ?? true),
    moderation_status: p.moderation_status === undefined ? 'approved' : p.moderation_status,
  };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

/** A fetch that answers from the portal; `calls` records every URL and init it got. */
export function portalFetch(portal: Portal) {
  const calls: { url: URL; init: RequestInit | undefined }[] = [];
  const fn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input.toString());
    calls.push({ url, init });
    if (portal.failWith) return json({}, portal.failWith.status, portal.failWith.headers);
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const q = url.searchParams;
    if (path === '/tags')
      return json({
        data: Object.entries(portal.tags ?? {}).map(([id, tag]) => ({ id, tag })),
      });
    if (path === '/sections') {
      const rows = portal.sections.filter((s) => s.tab_id === Number(q.get('tab_id')));
      return json({ data: rows.map((s) => ({ ...s, is_hidden_for_users: s.hidden ?? false })) });
    }
    if (path === '/posts') {
      const [section, tag] = [q.get('section'), q.get('tag_id')];
      const [limit, skip] = [Number(q.get('limit') ?? 10), Number(q.get('skip') ?? 0)];
      const rows = portal.posts.filter(
        (p) =>
          p.tab_id === TAB_SLUGS[q.get('tab') ?? ''] &&
          (section === null || String(p.section_id) === section) &&
          (tag === null || portal.listTags || (p.tags ?? []).includes(tag)),
      );
      // What a list row carries: no tags.
      const page = rows.slice(skip, skip + limit).map(full);
      const data = portal.listTags ? page : page.map((p) => ({ ...p, tags: undefined }));
      return json({ data, hasMore: skip + limit < rows.length, total: rows.length });
    }
    if (path === '/posts/search') {
      const term = (q.get('q') ?? '').toLowerCase();
      const rows = portal.posts.filter(
        (p) => p.tab_id === Number(q.get('tab_id')) && p.title.toLowerCase().includes(term),
      );
      return json({ data: rows.map((p) => ({ portal_post_key: p.id, title: p.title })) });
    }
    const comments = /^\/posts\/([^/]+)\/comments$/.exec(path);
    if (comments) return json({ data: portal.comments[comments[1]!] ?? [] });
    const p = portal.posts.find((x) => path === `/posts/${x.id}`);
    return p ? json({ data: full(p) }) : json({ message: 'Not found' }, 404);
  });
  return { fn, calls };
}

// ---- A small portal with one of everything -----------------------------------------

export { STAGING_TEST_SECTION_ID };
const [HELP, FEEDBACK, ROADMAP, CHANGELOG] = [
  BOARDS.help.id,
  BOARDS.requests.id,
  BOARDS.roadmap.id,
  BOARDS.changelog.id,
];
const at = (day: string) => `2026-${day}T10:00:00.000000Z`;
const post = (id: string, title: string, tab_id: number, more: Partial<FakePost> = {}) => ({
  id,
  title,
  tab_id,
  ...more,
});
const art = (id: string, title: string, section_id: number, tags: string[], more = {}) =>
  post(id, title, HELP, { section_id, tags, ...more });
const ask = (id: string, title: string, status_id: number, votes_count: number, day: string) =>
  post(id, title, FEEDBACK, { status_id, votes_count, created_at: at(day) });
// Roadmap and changelog posts are tagged "both" unless they say otherwise.
const lane = (id: string, status_id: number, more: Partial<FakePost> = {}) =>
  post(id, id, ROADMAP, { status_id, tags: [ROLE_TAGS.both], ...more });
const log = (id: string, title: string, status_id: number, day: string, more = {}) =>
  post(id, title, CHANGELOG, {
    status_id,
    latest_status_change_at: at(day),
    tags: [ROLE_TAGS.both],
    ...more,
  });
const say = (id: string, comment: string, name: string, role: string, day: string) => ({
  id,
  comment,
  author: { name, role },
  created_at: at(day),
});
/** Longer than a row's snippet and ProductLift's description_short. */
export const LONG =
  '<p>Use the filters on Explore to narrow mentors by country, subject and the language ' +
  'you want to speak. Each filter you pick keeps the mentors who match it, and the count ' +
  'beside Show mentors changes as you go, so you can see how many are left.</p>' +
  '<p>Clear one with its cross.</p>';
const VIDEO = '<p>https://stream.mux.com/AbCdEfGhIj0123456789</p>';
const STAGING = { section_id: STAGING_TEST_SECTION_ID };
const { both, mentee, mentor } = ROLE_TAGS;
/** Type tags on the sample portal: Bug and New feature only (Improvement and Other not made yet). */
export const TYPE_TAGS = { bug: 'tag-bug', newFeature: 'tag-new-feature' } as const;

export function samplePortal(): Portal {
  return {
    tags: {
      [mentee]: 'mentee',
      [mentor]: 'mentor',
      [both]: 'both',
      [TYPE_TAGS.bug]: 'bug',
      [TYPE_TAGS.newFeature]: 'new feature',
    },
    sections: [
      { id: 26321, tab_id: HELP, title: 'Getting started', description: 'Sign up and sign in.' },
      { id: 26325, tab_id: HELP, title: 'Finding a mentor' },
      { id: 26326, tab_id: HELP, title: 'Session types' },
      { id: 26330, tab_id: HELP, title: 'Sessions', hidden: true },
      { id: 99999, tab_id: HELP, title: 'Not in our config' },
      { id: STAGING_TEST_SECTION_ID, tab_id: FEEDBACK, title: 'Staging test', hidden: true },
    ],
    posts: [
      // Help: one per role tag, a draft, an untagged one, one in a hidden section.
      art('aBoth1', 'Sign in with an email code', 26321, [both], {
        views_count: 40,
        description: `<h1>Sign in</h1><p>Type the code.</p>${VIDEO}<script>alert(1)</script>`,
      }),
      art('aMentee1', 'Filters on Explore', 26325, [mentee], { description: LONG }),
      art('aMentor1', 'Create a session type', 26326, [mentor], {
        // As the team writes them: a hand-picked list ends the body.
        description:
          '<p>Name it and set a length.</p><h2>Related articles</h2><ul>' +
          '<li><a href="https://edufurther.productlift.dev/p/sign-in-aBoth1">Sign in</a></li>' +
          '<li><a href="https://edufurther.productlift.dev/p/elsewhere-Other1">Other</a></li>' +
          '</ul>',
      }),
      art('aDraft1', 'Install the app', 26321, [both], { is_published: false }),
      art('aUntag1', 'Untagged sign in', 26321, []),
      art('aHidden1', 'Join a session', 26330, [both]),
      // Feature requests: real ones (each role's, both, untagged), staging ones, one held
      // for moderation, roadmap items.
      {
        ...ask('rReal1', 'WhatsApp reminders', 33667, 41, '11-12'),
        categories: [20559, 93334],
        tags: [mentee, TYPE_TAGS.bug],
        // A member-written body: the image must not reach the page.
        description: '<p>WhatsApp reminders<img src="https://evil.test/pixel.png"></p>',
      },
      { ...ask('rReal2', 'Dark mode', 33668, 17, '11-19'), categories: [20561], tags: [both] },
      { ...ask('rMentor1', 'Block a mentee', 33667, 30, '11-20'), tags: [mentor] },
      { ...ask('rUntag1', 'No role tag', 33667, 50, '11-21'), tags: [] },
      { ...ask('rStage1', 'Staging test request', 33667, 2, '12-09'), ...STAGING, tags: [both] },
      {
        ...ask('rStage2', 'Older staging request', 33667, 5, '12-01'),
        ...STAGING,
        tags: [mentee],
      },
      post('rHeld1', 'Pending moderation', FEEDBACK, {
        moderation_status: 'pending',
        tags: [both],
      }),
      lane('mPlan1', 34189, { votes_count: 22, created_at: at('11-08') }),
      lane('mDoing1', 34190),
      lane('mReview1', 34191),
      ...[1, 2, 3, 4, 5, 6].map((n) =>
        lane(`mDone${n}`, 34192, { latest_status_change_at: at(`11-0${n}`) }),
      ),
      // Coming next for mentors only, and one with no role tag (shown to nobody).
      lane('mMentor1', 34189, { tags: [mentor] }),
      lane('mUntag1', 34189, { tags: [] }),
      // Changelog.
      log('cAdd1', 'Unread chats on Messages', 34285, '12-03', {
        description_changelog: '<p>The badge counts chats &amp; more.</p>',
      }),
      log('cFix1', 'Times in your time zone', 34286, '11-21'),
      log('cImp1', 'Faster pages', 34287, '12-01'),
      log('cDraft1', 'Not out yet', 34285, '12-09', { is_published: false }),
      // Role-tagged updates: mentors only, and one tagged for each role.
      log('cMentor1', 'Faster session type setup', 34287, '11-30', { tags: [mentor] }),
      log('cRoles1', 'Calmer emails', 34287, '11-25', { tags: [mentee, mentor] }),
      log('cUntag1', 'No role tag', 34285, '12-02', { tags: [] }),
    ],
    comments: {
      rReal1: [
        say(
          '2',
          '<p>Thanks. We&#039;ve moved this to Planned.</p>',
          'Edufurther',
          'admin',
          '11-14',
        ),
        say(
          '1',
          '<p>I miss <b>emails</b>.</p><script>alert(1)</script>',
          'Kemi Okafor',
          'x',
          '11-10',
        ),
        { ...say('3', 'spam', 'Spammer', 'member', '11-15'), moderation_status: 'rejected' },
      ],
      rStage1: [say('9', 'Staging comment', 'Tester', 'member', '12-09')],
    },
  };
}

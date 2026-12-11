// @vitest-environment node
import { NextRequest } from 'next/server';
import type {
  FeatureRequestDetail,
  FeatureRequestList,
  HelpArticle,
  HelpIndex,
  HelpSearch,
  WhatsNew,
} from '@/types/help';
import { ROLE_TAGS } from '@/lib/vendor/productlift/config';
import {
  LONG,
  STAGING_TEST_SECTION_ID,
  descriptionShort,
  portalFetch,
  samplePortal,
  type Portal,
} from '@/lib/vendor/productlift/_test/fakePortal';

const h = vi.hoisted(() => ({ userId: 'sub-1' as string | null }));
vi.mock('@/lib/vendor/supabase/server', () => ({ verifiedUserId: async () => h.userId }));

const { GET: sections } = await import('./sections/route');
const { GET: article } = await import('./articles/[key]/route');
const { GET: search } = await import('./search/route');
const { GET: requests } = await import('./requests/route');
const { GET: request } = await import('./requests/[key]/route');
const { GET: whatsNew } = await import('./whats-new/route');

const ORIGIN = 'https://app.test';
const req = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(`${ORIGIN}${path}`, { headers });
const params = (key: string) => ({ params: Promise.resolve({ key }) });

let portal: Portal;
let calls: ReturnType<typeof portalFetch>['calls'];

beforeEach(() => {
  h.userId = 'sub-1';
  portal = samplePortal();
  const fake = portalFetch(portal);
  calls = fake.calls;
  vi.stubGlobal('fetch', fake.fn);
  vi.stubEnv('PRODUCTLIFT_API_KEY', 'test-key');
  vi.stubEnv('PRODUCTLIFT_BASE_URL', '');
  vi.stubEnv('PRODUCTLIFT_INCLUDE_DRAFTS', '');
  vi.stubEnv('VERCEL_ENV', 'production');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Every route, called the way a page calls it. */
type Headers_ = Record<string, string>;
const ALL: [string, (hd?: Headers_) => Promise<Response>][] = [
  ['sections', (hd) => sections(req('/api/help/sections?role=mentee', hd))],
  ['article', (hd) => article(req('/api/help/articles/aBoth1?role=mentee', hd), params('aBoth1'))],
  ['search', (hd) => search(req('/api/help/search?q=sign&role=mentee', hd))],
  ['requests', (hd) => requests(req('/api/help/requests?role=mentee', hd))],
  ['request', (hd) => request(req('/api/help/requests/rReal1?role=mentee', hd), params('rReal1'))],
  ['whats-new', (hd) => whatsNew(req('/api/help/whats-new?role=mentee', hd))],
];
describe('every /api/help route', () => {
  it.each(ALL)(
    '%s: signed out → 401, no-store, and ProductLift is never called',
    async (_, call) => {
      h.userId = null;
      const res = await call();
      expect(res.status).toBe(401);
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(calls).toHaveLength(0);
    },
  );

  it.each(ALL)('%s: no API key → 503, no-store', async (_, call) => {
    vi.stubEnv('PRODUCTLIFT_API_KEY', '');
    const res = await call();
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(calls).toHaveLength(0);
  });

  it.each(ALL)('%s: another site → 403, before anything is read', async (_, call) => {
    const res = await call({ origin: 'https://evil.test' });
    expect(res.status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it.each(ALL)('%s: ProductLift rate-limited → 503 with Retry-After, no-store', async (_, call) => {
    portal.failWith = { status: 429, headers: { 'retry-after': '30' } };
    const res = await call();
    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('30');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it.each(ALL)('%s: ProductLift down → 502, no-store', async (_, call) => {
    portal.failWith = { status: 500 };
    const res = await call();
    expect(res.status).toBe(502);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it.each(ALL)('%s: happy path → 200, no-store, the key sent as a Bearer', async (_, call) => {
    const res = await call();
    expect(res.status).toBe(200);
    // Never kept by the browser: a copy there outlived a vote's revalidateTag (staging D3).
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) {
      expect(c.url.origin).toBe('https://edufurther.productlift.dev');
      expect(new Headers(c.init?.headers).get('authorization')).toBe('Bearer test-key');
    }
  });
});

describe('GET /api/help/sections', () => {
  it('a mentee: their sections in design order, articles tagged mentee or both, published only', async () => {
    const res = await sections(req('/api/help/sections?role=mentee'));
    const body = (await res.json()) as HelpIndex;
    expect(body.role).toBe('mentee');
    // Session types is mentor-only, Sessions is hidden, 99999 isn't ours.
    expect(body.sections.map((s) => s.slug)).toEqual(['start', 'find']);
    const start = body.sections[0]!;
    expect(start).toMatchObject({
      title: 'Getting started',
      description: 'Sign up and sign in.',
      icon: 'rocket_launch',
    });
    // The draft and the untagged article stay out.
    expect(start.articles.map((a) => a.key)).toEqual(['aBoth1']);
    expect(start.articles[0]).toMatchObject({ views: 40, draft: false, section: 'start' });
    expect(body.sections[1]!.articles.map((a) => a.key)).toEqual(['aMentee1']);
  });

  it('a mentor: mentor sections and articles, never a mentee-only one', async () => {
    const res = await sections(req('/api/help/sections?role=mentor'));
    const body = (await res.json()) as HelpIndex;
    expect(body.sections.map((s) => s.slug)).toEqual(['start', 'types']);
    const keys = body.sections.flatMap((s) => s.articles.map((a) => a.key));
    expect(keys).toEqual(['aBoth1', 'aMentor1']);
  });

  it('a snippet is the article’s own text cut on a word with one "…", never description_short (staging D1)', async () => {
    const body = (await (
      await sections(req('/api/help/sections?role=mentee'))
    ).json()) as HelpIndex;
    const a = body.sections.flatMap((s) => s.articles).find((x) => x.key === 'aMentee1')!;
    const text = LONG.replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    expect(a.excerpt).not.toBe(descriptionShort(LONG));
    expect(a.excerpt).not.toContain('...');
    expect(a.excerpt.endsWith('…')).toBe(true);
    expect(a.excerpt.length).toBeLessThanOrEqual(200);
    const head = a.excerpt.slice(0, -1);
    expect(text.startsWith(head)).toBe(true);
    // Cut between words, not inside one.
    expect(text[head.length]).toMatch(/[\s.,]/);
  });

  it('drafts show only when PRODUCTLIFT_INCLUDE_DRAFTS is "true", marked as drafts', async () => {
    vi.stubEnv('PRODUCTLIFT_INCLUDE_DRAFTS', 'true');
    const body = (await (
      await sections(req('/api/help/sections?role=mentee'))
    ).json()) as HelpIndex;
    const start = body.sections[0]!.articles;
    expect(start.map((a) => [a.key, a.draft])).toEqual([
      ['aDraft1', true],
      ['aBoth1', false],
    ]);
  });

  it('reads the help board once per role tag, through the shared cache with the help tag', async () => {
    await sections(req('/api/help/sections?role=mentor'));
    const lists = calls.filter((c) => c.url.pathname.endsWith('/posts'));
    expect(lists.map((c) => c.url.searchParams.get('tab'))).toEqual([
      'knowledge-base',
      'knowledge-base',
    ]);
    expect(lists.map((c) => c.url.searchParams.get('tag_id')).sort()).toEqual(
      ['796792ad-b639-4dd4-b451-4c8852f31a0d', 'bff3a8b4-fb53-4f30-b845-2a96c88aa12d'].sort(),
    );
    for (const c of calls)
      expect((c.init as { next?: unknown }).next).toEqual({ revalidate: 300, tags: ['help'] });
  });

  it('no role, or a made-up one → 400', async () => {
    expect((await sections(req('/api/help/sections'))).status).toBe(400);
    expect((await sections(req('/api/help/sections?role=admin'))).status).toBe(400);
  });

  it('a list that ignored tag_id but carries tags still never shows a mentor article to a mentee', async () => {
    portal.listTags = true;
    const body = (await (
      await sections(req('/api/help/sections?role=mentee'))
    ).json()) as HelpIndex;
    const keys = body.sections.flatMap((s) => s.articles.map((a) => a.key));
    expect(keys).toEqual(['aBoth1', 'aMentee1']);
  });

  it('a list row that leaves out is_published: hidden in production, shown where drafts are read', async () => {
    portal.posts.push({
      ...portal.posts[0]!,
      id: 'aNoFlag1',
      title: 'No flag',
      is_published: null,
    });
    const keys = async () =>
      (
        (await (await sections(req('/api/help/sections?role=mentee'))).json()) as HelpIndex
      ).sections[0]!.articles.map((a) => a.key);
    expect(await keys()).not.toContain('aNoFlag1');
    vi.stubEnv('PRODUCTLIFT_INCLUDE_DRAFTS', 'true');
    expect(await keys()).toContain('aNoFlag1');
  });
});

describe('GET /api/help/articles/{key}', () => {
  it('sanitised body, the Mux line a video block, h1 down to h2', async () => {
    const res = await article(req('/api/help/articles/aBoth1?role=mentor'), params('aBoth1'));
    const body = (await res.json()) as HelpArticle;
    expect(body).toMatchObject({
      key: 'aBoth1',
      title: 'Sign in with an email code',
      section: 'start',
      sectionTitle: 'Getting started',
      draft: false,
    });
    expect(body.body).toEqual([
      { kind: 'html', html: '<h2>Sign in</h2><p>Type the code.</p>' },
      { kind: 'video', playbackId: 'AbCdEfGhIj0123456789' },
    ]);
    expect(body.relatedKeys).toEqual([]);
  });

  it('the hand-picked Related list leaves the body as keys', async () => {
    const res = await article(req('/api/help/articles/aMentor1?role=mentor'), params('aMentor1'));
    const body = (await res.json()) as HelpArticle;
    expect(body.body).toEqual([{ kind: 'html', html: '<p>Name it and set a length.</p>' }]);
    // Every key stays: the page keeps only what the viewer's index has.
    expect(body.relatedKeys).toEqual(['aBoth1', 'Other1']);
  });

  it('role check: a mentee never gets a mentor article, and the reverse', async () => {
    expect(
      (await article(req('/api/help/articles/aMentor1?role=mentee'), params('aMentor1'))).status,
    ).toBe(404);
    expect(
      (await article(req('/api/help/articles/aMentee1?role=mentor'), params('aMentee1'))).status,
    ).toBe(404);
    expect(
      (await article(req('/api/help/articles/aMentee1?role=mentee'), params('aMentee1'))).status,
    ).toBe(200);
  });

  it('untagged, in a hidden section, on another board, or not there → 404', async () => {
    for (const key of ['aUntag1', 'aHidden1', 'rReal1', 'nope1']) {
      const res = await article(req(`/api/help/articles/${key}?role=mentee`), params(key));
      expect(res.status, key).toBe(404);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('a draft: 404 in production, shown where drafts are read', async () => {
    const call = () => article(req('/api/help/articles/aDraft1?role=mentee'), params('aDraft1'));
    expect((await call()).status).toBe(404);
    vi.stubEnv('PRODUCTLIFT_INCLUDE_DRAFTS', 'true');
    const res = await call();
    expect(res.status).toBe(200);
    expect(((await res.json()) as HelpArticle).draft).toBe(true);
  });

  it('a key of the wrong shape never reaches ProductLift', async () => {
    for (const key of ['../tabs', 'a b', 'x'.repeat(40), '']) {
      const res = await article(req('/api/help/articles/x?role=mentee'), params(key));
      expect(res.status, key).toBe(404);
    }
    expect(calls).toHaveLength(0);
  });
});

describe('GET /api/help/search', () => {
  it('results in ProductLift order, only what the role sees, query trimmed', async () => {
    const res = await search(req('/api/help/search?q=%20%20sign%20%20&role=mentor'));
    const body = (await res.json()) as HelpSearch;
    expect(body.query).toBe('sign');
    // "Untagged sign in" matches the search but isn't shown to anyone.
    expect(body.results.map((r) => r.key)).toEqual(['aBoth1']);
    const s = calls.find((c) => c.url.pathname.endsWith('/posts/search'))!;
    expect(s.url.searchParams.get('tab_id')).toBe('22376');
    expect(s.url.searchParams.get('q')).toBe('sign');
    // Other roles' matches must not crowd this role's out of the cut.
    expect(s.url.searchParams.get('limit')).toBe('100');
  });

  it('a mentee does not find a mentor article', async () => {
    const res = await search(req('/api/help/search?q=session&role=mentee'));
    expect(((await res.json()) as HelpSearch).results).toEqual([]);
  });

  it('under 2 or over 100 characters, or no role → 400, nothing read', async () => {
    for (const q of ['', 'a', ' a ', 'x'.repeat(101)])
      expect((await search(req(`/api/help/search?q=${q}&role=mentee`))).status, q).toBe(400);
    expect((await search(req('/api/help/search?q=sign'))).status).toBe(400);
    expect(calls).toHaveLength(0);
  });
});

describe('GET /api/help/requests (production)', () => {
  it('most votes first: Feedback and Roadmap, the role’s only, our words, never staging', async () => {
    const res = await requests(req('/api/help/requests?sort=top&role=mentee'));
    const body = (await res.json()) as FeatureRequestList;
    expect(body.sort).toBe('top');
    const keys = body.requests.map((r) => r.key);
    expect(keys.slice(0, 3)).toEqual(['rReal1', 'mPlan1', 'rReal2']);
    expect(keys).not.toContain('rStage1');
    expect(keys).not.toContain('rStage2');
    // Held for moderation.
    expect(keys).not.toContain('rHeld1');
    // Another role's (Feedback and Roadmap), and untagged ones: shown to nobody here.
    for (const k of ['rMentor1', 'rUntag1', 'mMentor1', 'mUntag1']) expect(keys).not.toContain(k);
    expect(body.requests[0]).toMatchObject({
      status: 'review',
      statusLabel: 'Under review',
      statusTone: 'pending',
      // Its area, not ProductLift's own Feature; its type from its tag.
      category: 'Sessions',
      type: 'Bug',
      votes: 41,
    });
    expect(body.requests.find((r) => r.key === 'mPlan1')).toMatchObject({
      status: 'planned',
      statusLabel: 'Planned',
      statusTone: 'progress',
    });
    // Custom (20561) is not one of ours, and it has no type.
    expect(body.requests.find((r) => r.key === 'rReal2')).toMatchObject({
      category: null,
      type: null,
    });
    expect(calls.map((c) => c.url.searchParams.get('section'))).not.toContain(
      String(STAGING_TEST_SECTION_ID),
    );
    for (const c of calls.filter((x) => x.url.pathname.endsWith('/posts')))
      expect((c.init as { next?: unknown }).next).toEqual({ revalidate: 60, tags: ['requests'] });
  });

  it('a mentor sees mentors’ requests and both, never a mentee’s', async () => {
    const body = (await (
      await requests(req('/api/help/requests?sort=top&role=mentor'))
    ).json()) as FeatureRequestList;
    const keys = body.requests.map((r) => r.key);
    expect(keys).toContain('rMentor1');
    expect(keys).toContain('mMentor1');
    expect(keys).toContain('rReal2');
    expect(keys).not.toContain('rReal1');
    expect(keys).not.toContain('rUntag1');
  });

  it('a type list failing leaves the types off, never the list', async () => {
    const real = portalFetch(portal).fn;
    vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) =>
      new URL(String(input)).searchParams.get('tag_id')?.startsWith('tag-')
        ? Promise.resolve(new Response('{}', { status: 500 }))
        : real(input, init),
    );
    const res = await requests(req('/api/help/requests?sort=top&role=mentee'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as FeatureRequestList;
    // rReal1's Bug tag isn't known now: its Feature category stands in.
    expect(body.requests.find((r) => r.key === 'rReal1')!.type).toBe('New feature');
  });

  it('no role → 400, nothing read', async () => {
    expect((await requests(req('/api/help/requests?sort=top'))).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('lists that came back with tags must each carry one of the role’s (fail closed)', async () => {
    portal.listTags = true;
    const body = (await (
      await requests(req('/api/help/requests?sort=top&role=mentee'))
    ).json()) as FeatureRequestList;
    const keys = body.requests.map((r) => r.key);
    expect(keys).toContain('rReal1');
    expect(keys).not.toContain('rMentor1');
    expect(keys).not.toContain('rUntag1');
  });

  it('newest first', async () => {
    const body = (await (
      await requests(req('/api/help/requests?sort=new&role=mentee'))
    ).json()) as FeatureRequestList;
    const dates = body.requests.map((r) => Date.parse(r.createdAt ?? ''));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
    const keys = body.requests.map((r) => r.key);
    expect(keys.indexOf('rReal2')).toBeLessThan(keys.indexOf('rReal1'));
  });

  it('any other sort → 400', async () => {
    expect((await requests(req('/api/help/requests?sort=hot&role=mentee'))).status).toBe(400);
  });
});

describe('GET /api/help/requests (preview, development, local)', () => {
  beforeEach(() => vi.stubEnv('VERCEL_ENV', 'preview'));

  it('only the staging section, read from ProductLift by section, no Roadmap', async () => {
    const body = (await (
      await requests(req('/api/help/requests?role=mentee'))
    ).json()) as FeatureRequestList;
    expect(body.requests.map((r) => r.key)).toEqual(['rStage2', 'rStage1']);
    const lists = calls.filter((c) => c.url.pathname.endsWith('/posts'));
    expect(lists.length).toBeGreaterThan(0);
    for (const c of lists) {
      expect(c.url.searchParams.get('section')).toBe(String(STAGING_TEST_SECTION_ID));
      expect(c.url.searchParams.get('tab')).toBe('feedback');
    }
  });

  it('with VERCEL_ENV unset (local, tests) too', async () => {
    vi.stubEnv('VERCEL_ENV', '');
    const body = (await (
      await requests(req('/api/help/requests?role=mentee'))
    ).json()) as FeatureRequestList;
    expect(body.requests.map((r) => r.key)).toEqual(['rStage2', 'rStage1']);
  });

  it('a real member’s request is not found here, a staging one is, and is writable', async () => {
    expect(
      (await request(req('/api/help/requests/rReal1?role=mentee'), params('rReal1'))).status,
    ).toBe(404);
    expect(
      (await request(req('/api/help/requests/mPlan1?role=mentee'), params('mPlan1'))).status,
    ).toBe(404);
    const res = await request(req('/api/help/requests/rStage1?role=mentee'), params('rStage1'));
    const body = (await res.json()) as FeatureRequestDetail;
    expect(body.writable).toBe(true);
    expect(body.comments.map((c) => c.body)).toEqual(['Staging comment']);
  });
});

describe('GET /api/help/requests/{key} (production)', () => {
  it('the request, its sanitised body and its comments as plain text, oldest first', async () => {
    const res = await request(req('/api/help/requests/rReal1?role=mentee'), params('rReal1'));
    const body = (await res.json()) as FeatureRequestDetail;
    expect(body.request).toMatchObject({ key: 'rReal1', status: 'review', votes: 41, type: 'Bug' });
    expect(body.request.body).toEqual([{ kind: 'html', html: '<p>WhatsApp reminders</p>' }]);
    expect(body.writable).toBe(true);
    // The rejected comment is gone; names are cut to a first name and initial.
    const at = (d: string) => `2026-${d}T10:00:00.000000Z`;
    expect(body.comments).toEqual([
      {
        id: '1',
        author: 'Kemi O.',
        team: false,
        body: 'I miss emails.',
        createdAt: at('11-10'),
        parentId: null,
      },
      {
        id: '2',
        author: 'EduFurther team',
        team: true,
        body: "Thanks. We've moved this to Planned.",
        createdAt: at('11-14'),
        parentId: null,
      },
    ]);
  });

  it('comments: the count is what the page shows, and the list reads it back (staging D4)', async () => {
    // ProductLift's comments_count stays 0 with a comment posted; comments_list has it.
    portal.comments.mPlan1 = [
      { id: '7', comment: '<p>Yes please</p>', author: { name: 'Ada', role: 'x' } },
    ];
    const row = async () =>
      (
        (await (
          await requests(req('/api/help/requests?sort=top&role=mentee'))
        ).json()) as FeatureRequestList
      ).requests.find((r) => r.key === 'mPlan1')!.comments;
    expect(await row()).toBe(0);
    const res = await request(req('/api/help/requests/mPlan1?role=mentee'), params('mPlan1'));
    const detail = (await res.json()) as FeatureRequestDetail;
    expect(detail.request.comments).toBe(1);
    expect(detail.comments).toHaveLength(1);
    // No comments read per row: the list asks ProductLift for lists (and the tag names) only.
    calls.length = 0;
    expect(await row()).toBe(1);
    expect(calls.every((c) => /\/(posts|tags)$/.test(c.url.pathname))).toBe(true);
  });

  it('a staging request, a help article, one held for moderation, or not this role’s → 404', async () => {
    for (const key of ['rStage1', 'aBoth1', 'rHeld1', 'rMentor1', 'rUntag1', 'mMentor1', 'mUntag1'])
      expect(
        (await request(req(`/api/help/requests/${key}?role=mentee`), params(key))).status,
        key,
      ).toBe(404);
  });
});

describe('GET /api/help/whats-new', () => {
  it('published updates newest first in our tags, and the lanes in the design order', async () => {
    const res = await whatsNew(req('/api/help/whats-new?role=mentee'));
    const body = (await res.json()) as WhatsNew;
    expect(body.updates.map((u) => [u.key, u.tag, u.tagLabel])).toEqual([
      ['cAdd1', 'new', 'New'],
      ['cImp1', 'improved', 'Improved'],
      ['cRoles1', 'improved', 'Improved'],
      ['cFix1', 'fixed', 'Fixed'],
    ]);
    expect(body.updates[0]).toMatchObject({
      summary: 'The badge counts chats & more.',
      date: '2026-12-03T10:00:00.000000Z',
    });
    expect(body.updates.map((u) => u.tagTone)).toEqual([
      'progress',
      'success',
      'success',
      'pending',
    ]);
    expect(body.lanes.map((l) => [l.id, l.label, l.tone])).toEqual([
      ['progress', 'In progress', 'success'],
      ['planned', 'Planned', 'progress'],
      ['shipped', 'Shipped recently', 'success'],
    ]);
    expect(body.lanes[0]!.items.map((i) => i.key)).toEqual(['mDoing1', 'mReview1']);
    expect(body.lanes[1]!.items.map((i) => i.key)).toEqual(['mPlan1']);
    // The five most recently shipped.
    expect(body.lanes[2]!.items.map((i) => i.key).join()).toBe(
      'mDone6,mDone5,mDone4,mDone3,mDone2',
    );
    const cache = { revalidate: 300, tags: ['whats-new'] };
    for (const c of calls) expect((c.init as { next?: unknown }).next).toEqual(cache);
  });

  it('a draft update shows only where drafts are read', async () => {
    vi.stubEnv('PRODUCTLIFT_INCLUDE_DRAFTS', 'true');
    const body = (await (
      await whatsNew(req('/api/help/whats-new?role=mentee'))
    ).json()) as WhatsNew;
    expect(body.updates[0]!.key).toBe('cDraft1');
  });

  const whatsNewFor = async (role: string) =>
    (await (await whatsNew(req(`/api/help/whats-new?role=${role}`))).json()) as WhatsNew;

  it('updates: tagged for the role or both show; the other role’s and untagged ones don’t', async () => {
    const keys = async (role: string) => (await whatsNewFor(role)).updates.map((u) => u.key);
    expect(await keys('mentor')).toEqual(['cAdd1', 'cImp1', 'cMentor1', 'cRoles1', 'cFix1']);
    expect(await keys('mentee')).toEqual(['cAdd1', 'cImp1', 'cRoles1', 'cFix1']);
  });

  it('Coming next: the same role rule, in the roadmap’s own order (staging D2)', async () => {
    const planned = async (role: string) =>
      (await whatsNewFor(role)).lanes.find((l) => l.id === 'planned')!.items.map((i) => i.key);
    expect(await planned('mentee')).toEqual(['mPlan1']);
    calls.length = 0;
    expect(await planned('mentor')).toEqual(['mPlan1', 'mMentor1']);
    // Read once per role tag, as the help board is.
    const roadmapTags = calls
      .filter((c) => c.url.searchParams.get('tab') === 'roadmap')
      .map((c) => c.url.searchParams.get('tag_id'));
    expect(roadmapTags).toEqual(expect.arrayContaining([ROLE_TAGS.mentor, ROLE_TAGS.both]));
    expect(roadmapTags).not.toContain(ROLE_TAGS.mentee);
  });

  it('a list that ignored tag_id but carries tags still keeps the other role’s items out', async () => {
    portal.listTags = true;
    const body = await whatsNewFor('mentee');
    expect(body.lanes.flatMap((l) => l.items.map((i) => i.key))).not.toContain('mMentor1');
    expect(body.updates.map((u) => u.key)).not.toContain('cMentor1');
  });

  it('no role, or another one → 400, and ProductLift is never called', async () => {
    for (const q of ['', '?role=admin'])
      expect((await whatsNew(req(`/api/help/whats-new${q}`))).status, q).toBe(400);
    expect(calls).toHaveLength(0);
  });
});

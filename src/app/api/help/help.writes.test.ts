// @vitest-environment node
import { NextRequest } from 'next/server';
import type {
  FeatureRequest,
  FeatureRequestComment,
  FeatureRequestSimilar,
  FeatureRequestVotes,
} from '@/types/help';
import { ROLE_TAGS } from '@/lib/vendor/productlift/config';
import {
  STAGING_TEST_SECTION_ID,
  TYPE_TAGS,
  samplePortal,
} from '@/lib/vendor/productlift/_test/fakePortal';
import {
  writeFetch,
  writePortal,
  type WritePortal,
} from '@/lib/vendor/productlift/_test/fakeWrites';

const h = vi.hoisted(() => ({
  member: { id: 'sub-1', email: 'ada@example.com', accessToken: 'tok' } as {
    id: string;
    email: string;
    accessToken: string | null;
  } | null,
  used: new Map<string, number>(),
  revalidated: [] as string[],
  name: 'Ada Okeke' as string | null,
  voted: new Map<string, string[]>(),
  commentCounts: new Map<string, number>(),
}));
vi.mock('@/lib/vendor/supabase/server', () => ({
  verifiedUserId: async () => h.member?.id ?? null,
  verifiedMember: async () => h.member,
}));
vi.mock('@/lib/api/data/memberName', () => ({ fetchMemberName: async () => h.name }));
vi.mock('next/cache', () => ({ revalidateTag: (tag: string) => h.revalidated.push(tag) }));
vi.mock('@/lib/vendor/runtimeCache', () => ({
  usedToday: async (kind: string, id: string) => h.used.get(`${kind}:${id}`) ?? 0,
  countToday: async (kind: string, id: string) => {
    h.used.set(`${kind}:${id}`, (h.used.get(`${kind}:${id}`) ?? 0) + 1);
  },
  votedFor: async (id: string) => h.voted.get(id) ?? null,
  recordVote: async (id: string, key: string, on: boolean) => {
    const keys = new Set(h.voted.get(id) ?? []);
    if (on) keys.add(key);
    else keys.delete(key);
    h.voted.set(id, [...keys]);
  },
  commentCounts: async (keys: string[]) =>
    Object.fromEntries(
      keys.flatMap((k) => (h.commentCounts.has(k) ? [[k, h.commentCounts.get(k)]] : [])),
    ),
  recordCommentCount: async (key: string, n: number | ((r?: number) => number | undefined)) => {
    const next = typeof n === 'function' ? n(h.commentCounts.get(key)) : n;
    if (next !== undefined) h.commentCounts.set(key, next);
  },
}));

const { POST: create } = await import('./requests/route');
const { PUT: vote, DELETE: unvote } = await import('./requests/[key]/vote/route');
const { POST: comment } = await import('./requests/[key]/comments/route');
const { GET: myVotes } = await import('./requests/votes/route');
const { GET: similar } = await import('./requests/similar/route');
const { forgetMembers } = await import('@/lib/vendor/productlift/member');

const ORIGIN = 'https://app.test';
/** A type and area every role may pick. */
const PICK = { type: 'New feature', area: 'App' };
const SAME = { origin: ORIGIN, 'content-type': 'application/json' };
const send = (
  path: string,
  method: string,
  body?: unknown,
  headers: Record<string, string> = SAME,
) =>
  new NextRequest(`${ORIGIN}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const get = (path: string) => new NextRequest(`${ORIGIN}${path}`);
const params = (key: string) => ({ params: Promise.resolve({ key }) });

let portal: WritePortal;
let calls: ReturnType<typeof writeFetch>['calls'];
const writes = () => calls.filter((c) => (c.init?.method ?? 'GET') !== 'GET');

beforeEach(() => {
  h.member = { id: 'sub-1', email: 'ada@example.com', accessToken: 'tok' };
  h.used.clear();
  h.voted.clear();
  h.commentCounts.clear();
  h.revalidated = [];
  h.name = 'Ada Okeke';
  forgetMembers();
  portal = writePortal(samplePortal());
  const fake = writeFetch(portal);
  calls = fake.calls;
  vi.stubGlobal('fetch', fake.fn);
  vi.stubEnv('PRODUCTLIFT_API_KEY', 'test-key');
  vi.stubEnv('PRODUCTLIFT_BASE_URL', '');
  // Not production: the staging section only.
  vi.stubEnv('VERCEL_ENV', 'preview');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const ALL_WRITES: [string, (hd?: Record<string, string>) => Promise<Response>][] = [
  [
    'create',
    (hd) =>
      create(send('/api/help/requests?role=mentee', 'POST', { title: 'Dark mode', ...PICK }, hd)),
  ],
  [
    'vote',
    (hd) =>
      vote(
        send('/api/help/requests/rStage1/vote?role=mentee', 'PUT', undefined, hd),
        params('rStage1'),
      ),
  ],
  [
    'unvote',
    (hd) =>
      unvote(
        send('/api/help/requests/rStage1/vote?role=mentee', 'DELETE', undefined, hd),
        params('rStage1'),
      ),
  ],
  [
    'comment',
    (hd) =>
      comment(
        send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: 'Yes please' }, hd),
        params('rStage1'),
      ),
  ],
];

describe('every /api/help write', () => {
  it.each(ALL_WRITES)(
    '%s: another site, or no Origin at all → 403, nothing sent',
    async (_, call) => {
      for (const hd of [
        { origin: 'https://evil.test', 'content-type': 'application/json' },
        { 'content-type': 'application/json' },
      ] as Record<string, string>[]) {
        const res = await call(hd);
        expect(res.status).toBe(403);
      }
      expect(calls).toHaveLength(0);
    },
  );

  it.each(ALL_WRITES)('%s: signed out → 401, no-store, nothing sent', async (_, call) => {
    h.member = null;
    const res = await call();
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(calls).toHaveLength(0);
  });

  it.each(ALL_WRITES)('%s: no API key → 503, nothing sent', async (_, call) => {
    vi.stubEnv('PRODUCTLIFT_API_KEY', '');
    expect((await call()).status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  it.each(ALL_WRITES)('%s: ProductLift rate-limited → 503 with Retry-After', async (_, call) => {
    portal.failWith = { status: 429, headers: { 'retry-after': '30' } };
    const res = await call();
    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('30');
  });

  it.each(ALL_WRITES)('%s: answers no-store, and never names ProductLift', async (_, call) => {
    const res = await call();
    expect(res.status).toBeLessThan(300);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.text()).not.toMatch(/productlift/i);
  });
});

describe('who a write is made as', () => {
  it('a member new to ProductLift is created once, silently, with their name and Supabase id', async () => {
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    await vote(send('/api/help/requests/rStage2/vote?role=mentee', 'PUT'), params('rStage2'));
    const made = writes().filter((c) => c.url.pathname.endsWith('/users'));
    expect(made).toHaveLength(1);
    expect(JSON.parse(String(made[0]!.init!.body))).toEqual({
      email: 'ada@example.com',
      role: 'member',
      name: 'Ada Okeke',
      sso_uid: 'sub-1',
      skip_email: true,
      verified: true,
      // Not production: labelled a test user.
      segment_metadata: { env: 'staging', test_user: 'yes' },
    });
  });

  it('outside production, the "Test users" group is added once its id is set', async () => {
    vi.stubEnv('PRODUCTLIFT_TEST_GROUP_ID', ' grp-test ');
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    const made = writes().find((c) => c.url.pathname.endsWith('/users'));
    expect(JSON.parse(String(made!.init!.body))).toMatchObject({ group_ids: ['grp-test'] });
  });

  it('in production, a member is created with no test label and no group', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('PRODUCTLIFT_TEST_GROUP_ID', 'grp-test');
    await vote(send('/api/help/requests/rReal1/vote?role=mentee', 'PUT'), params('rReal1'));
    const made = writes().find((c) => c.url.pathname.endsWith('/users'));
    const body = JSON.parse(String(made!.init!.body)) as Record<string, unknown>;
    expect(body).not.toHaveProperty('segment_metadata');
    expect(body).not.toHaveProperty('group_ids');
  });

  it('an existing ProductLift user is found by email, never created again', async () => {
    portal.users['ada@example.com'] = { id: '11111111-1111-4111-8111-111111111111', name: 'Ada' };
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    expect(writes().some((c) => c.url.pathname.endsWith('/users'))).toBe(false);
    expect(portal.votes.rStage1).toEqual(['11111111-1111-4111-8111-111111111111']);
  });

  it('a kept user the portal no longer has (deleted): looked up again, made anew, each write goes through once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // Kept from an earlier write, then deleted on the portal.
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    const old = portal.users['ada@example.com']!.id;
    delete portal.users['ada@example.com'];
    portal.votes.rStage1 = [];

    const made = await create(
      send('/api/help/requests?role=mentee', 'POST', { title: 'Dark mode', ...PICK }),
    );
    expect(made.status).toBe(201);
    const fresh = portal.users['ada@example.com']!.id;
    expect(fresh).not.toBe(old);
    expect(portal.votes[portal.posts.at(-1)!.id]).toEqual([fresh]);

    // Deleted again: a vote and a comment recover the same way.
    delete portal.users['ada@example.com'];
    expect(
      (await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1')))
        .status,
    ).toBe(200);
    delete portal.users['ada@example.com'];
    expect(
      (
        await comment(
          send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: 'Yes please' }),
          params('rStage1'),
        )
      ).status,
    ).toBe(201);
    expect(warn).toHaveBeenCalledTimes(3);
    // The member's lookup was dropped each time, so the next one isn't the stale answer.
    expect(h.revalidated.filter((t) => t === 'member:sub-1').length).toBeGreaterThanOrEqual(3);
    warn.mockRestore();
  });

  it('a member with no saved name is never named from their email', async () => {
    h.name = null;
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    expect(portal.users['ada@example.com']!.name).toBe('Member');
  });

  it('the key never leaves in a body, and goes as a Bearer header', async () => {
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    for (const c of writes()) {
      expect(new Headers(c.init!.headers).get('authorization')).toBe('Bearer test-key');
      expect(String(c.init?.body ?? '')).not.toContain('test-key');
    }
  });
});

describe('votes', () => {
  it('voting twice and taking back a vote never made are both fine (idempotent)', async () => {
    for (let i = 0; i < 2; i++) {
      const res = await vote(
        send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'),
        params('rStage1'),
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ key: 'rStage1', voted: true });
    }
    expect(portal.votes.rStage1).toHaveLength(1);
    for (let i = 0; i < 2; i++) {
      const res = await unvote(
        send('/api/help/requests/rStage1/vote?role=mentee', 'DELETE'),
        params('rStage1'),
      );
      expect(res.status).toBe(200);
    }
    expect(portal.votes.rStage1).toEqual([]);
  });

  it('refreshes that request’s voters and the lists, nothing more', async () => {
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    expect(h.revalidated).toEqual(expect.arrayContaining(['votes:rStage1', 'requests']));
    expect(h.revalidated.some((t) => t.startsWith('votes:') && t !== 'votes:rStage1')).toBe(false);
  });

  it('outside production, a real member’s request is never written to (404)', async () => {
    const res = await vote(
      send('/api/help/requests/rReal1/vote?role=mentee', 'PUT'),
      params('rReal1'),
    );
    expect(res.status).toBe(404);
    expect(writes()).toHaveLength(0);
  });

  it('in production, the staging section is never written to (404), real ones are', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(
      (await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1')))
        .status,
    ).toBe(404);
    expect(
      (await vote(send('/api/help/requests/rReal1/vote?role=mentee', 'PUT'), params('rReal1')))
        .status,
    ).toBe(200);
  });

  it('another role’s request, or one with no role tag, is not found (404), never written', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    for (const key of ['rMentor1', 'rUntag1']) {
      expect(
        (await vote(send(`/api/help/requests/${key}/vote?role=mentee`, 'PUT'), params(key))).status,
      ).toBe(404);
      expect(
        (
          await comment(
            send(`/api/help/requests/${key}/comments?role=mentee`, 'POST', { body: 'Me too' }),
            params(key),
          )
        ).status,
      ).toBe(404);
    }
    expect(
      (await vote(send('/api/help/requests/rMentor1/vote?role=mentor', 'PUT'), params('rMentor1')))
        .status,
    ).toBe(200);
    expect(writes().filter((c) => /\/posts\/rUntag1/.test(c.url.pathname))).toHaveLength(0);
  });

  it('no role → 400, nothing sent', async () => {
    expect(
      (await vote(send('/api/help/requests/rStage1/vote', 'PUT'), params('rStage1'))).status,
    ).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('a key that isn’t ProductLift’s shape → 404 before anything is sent', async () => {
    const res = await vote(
      send('/api/help/requests/..%2Fusers/vote?role=mentee', 'PUT'),
      params('../users'),
    );
    expect(res.status).toBe(404);
    expect(calls).toHaveLength(0);
  });

  const voterReads = () => calls.filter((c) => /\/posts\/\w+\/votes$/.test(c.url.pathname));

  it('GET votes (the list): what this member voted for here, with no ProductLift call', async () => {
    let res = await myVotes(get('/api/help/requests/votes'));
    expect(await res.json()).toEqual({ keys: [] });
    expect(calls).toHaveLength(0);
    await vote(send('/api/help/requests/rStage2/vote?role=mentee', 'PUT'), params('rStage2'));
    await vote(send('/api/help/requests/rStage1/vote?role=mentee', 'PUT'), params('rStage1'));
    await unvote(send('/api/help/requests/rStage1/vote?role=mentee', 'DELETE'), params('rStage1'));
    calls.length = 0;
    res = await myVotes(get('/api/help/requests/votes'));
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(((await res.json()) as FeatureRequestVotes).keys).toEqual(['rStage2']);
    expect(calls).toHaveLength(0);
  });

  it('a new request records its author’s vote', async () => {
    const made = (await (
      await create(send('/api/help/requests?role=mentee', 'POST', { title: 'Dark mode', ...PICK }))
    ).json()) as FeatureRequest;
    const res = await myVotes(get('/api/help/requests/votes'));
    expect(((await res.json()) as FeatureRequestVotes).keys).toEqual([made.key]);
  });

  it('GET votes?key (a request’s page): one voter list read, and the record put right', async () => {
    // Voted on the portal: our record doesn't know.
    portal.users['ada@example.com'] = { id: '11111111-1111-4111-8111-111111111111', name: 'Ada' };
    portal.votes.rStage2 = ['11111111-1111-4111-8111-111111111111'];
    let res = await myVotes(get('/api/help/requests/votes?key=rStage2&role=mentee'));
    expect(await res.json()).toEqual({ keys: ['rStage2'] });
    expect(voterReads().map((c) => c.url.pathname)).toEqual([
      expect.stringContaining('/posts/rStage2/votes'),
    ]);
    calls.length = 0;
    res = await myVotes(get('/api/help/requests/votes'));
    expect(((await res.json()) as FeatureRequestVotes).keys).toEqual(['rStage2']);
    expect(calls).toHaveLength(0);
  });

  it('GET votes?key: no user yet or no votes → none, no voter list read; a bad key → 400', async () => {
    let res = await myVotes(get('/api/help/requests/votes?key=rStage1&role=mentee'));
    expect(await res.json()).toEqual({ keys: [] });
    expect(voterReads()).toHaveLength(0);
    expect(writes()).toHaveLength(0);
    calls.length = 0;
    res = await myVotes(get('/api/help/requests/votes?key=..%2Fusers'));
    expect(res.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('GET votes?key: a request not writable here → 404', async () => {
    const res = await myVotes(get('/api/help/requests/votes?key=rReal1&role=mentee'));
    expect(res.status).toBe(404);
  });
});

describe('comments', () => {
  it('posts the member’s text escaped, silently, and answers it as plain text', async () => {
    const res = await comment(
      send('/api/help/requests/rStage1/comments?role=mentee', 'POST', {
        body: '  <b>Yes</b> & please​ ',
      }),
      params('rStage1'),
    );
    expect(res.status).toBe(201);
    const sent = writes().find((c) => c.url.pathname.endsWith('/comments'))!;
    expect(JSON.parse(String(sent.init!.body))).toMatchObject({
      comment: '<p>&lt;b&gt;Yes&lt;/b&gt; &amp; please</p>',
      silent: true,
    });
    const body = (await res.json()) as FeatureRequestComment;
    expect(body).toMatchObject({ author: 'Ada O.', team: false, body: '<b>Yes</b> & please' });
  });

  it('one more on the comment count its page recorded; none recorded, none guessed (D4)', async () => {
    const post = (key: string) =>
      comment(
        send(`/api/help/requests/${key}/comments?role=mentee`, 'POST', { body: 'Me too' }),
        params(key),
      );
    h.commentCounts.set('rStage1', 1);
    expect((await post('rStage1')).status).toBe(201);
    expect(h.commentCounts.get('rStage1')).toBe(2);
    h.commentCounts.clear();
    expect((await post('rStage1')).status).toBe(201);
    expect(h.commentCounts.has('rStage1')).toBe(false);
  });

  it('under 3 characters, not JSON, or too big → 400, nothing sent', async () => {
    for (const r of [
      send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: ' ok ' }),
      send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: 42 }),
      send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: 'x'.repeat(20_000) }),
      send(
        '/api/help/requests/rStage1/comments?role=mentee',
        'POST',
        { body: 'Long enough' },
        { origin: ORIGIN, 'content-type': 'text/plain' },
      ),
    ]) {
      expect((await comment(r, params('rStage1'))).status).toBe(400);
    }
    expect(calls).toHaveLength(0);
  });

  it('30 a day per member: the 31st is 429, and a failed one doesn’t count', async () => {
    h.used.set('comment:sub-1', 29);
    portal.failWith = { status: 500 };
    const failed = await comment(
      send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: 'Yes please' }),
      params('rStage1'),
    );
    expect(failed.status).toBe(502);
    portal.failWith = undefined;
    const ok = await comment(
      send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: 'Yes please' }),
      params('rStage1'),
    );
    expect(ok.status).toBe(201);
    const before = calls.length;
    const over = await comment(
      send('/api/help/requests/rStage1/comments?role=mentee', 'POST', { body: 'Yes please' }),
      params('rStage1'),
    );
    expect(over.status).toBe(429);
    expect(calls).toHaveLength(before);
  });
});

describe('new requests', () => {
  it('outside production: in the staging section, Gathering votes, its area, with the author’s vote', async () => {
    const res = await create(
      send('/api/help/requests?role=mentee', 'POST', {
        title: '  WhatsApp\n reminders ',
        details: 'An hour <before>',
        type: 'New feature',
        area: 'Sessions',
      }),
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as FeatureRequest & { pending: boolean };
    expect(body).toMatchObject({
      title: 'WhatsApp reminders',
      type: 'New feature',
      category: 'Sessions',
      status: 'review',
      votes: 1,
      pending: false,
    });
    const made = portal.posts.at(-1)!;
    expect(made).toMatchObject({
      title: 'WhatsApp reminders',
      section_id: STAGING_TEST_SECTION_ID,
      status_id: 33667,
      // The area is the post's one category; the role and the type are tags.
      categories: [93334],
      tags: [ROLE_TAGS.mentee, TYPE_TAGS.newFeature],
      description: '<p>An hour &lt;before&gt;</p>',
    });
    expect(portal.votes[made.id]).toHaveLength(1);
    expect(body).toMatchObject({ voted: true });
  });

  it('the author’s vote failing: the request stands, but its vote isn’t counted or recorded', async () => {
    const fake = writeFetch(portal);
    vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) =>
      init?.method === 'POST' && /\/posts\/[^/]+\/votes\//.test(String(input))
        ? Promise.resolve(new Response('{}', { status: 500 }))
        : fake.fn(input, init),
    );
    const res = await create(
      send('/api/help/requests?role=mentee', 'POST', { title: 'Dark mode', ...PICK }),
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as FeatureRequest & { voted: boolean };
    expect(body).toMatchObject({ voted: false, votes: 0 });
    const mine = await myVotes(get('/api/help/requests/votes'));
    expect(((await mine.json()) as FeatureRequestVotes).keys).toEqual([]);
  });

  it('tags sent by name (openapi.json), in one PATCH after the create', async () => {
    await create(
      send('/api/help/requests?role=mentor', 'POST', { title: 'Calendar sync', ...PICK }),
    );
    const patches = writes().filter((c) => c.init?.method === 'PATCH');
    expect(patches).toHaveLength(1);
    expect(JSON.parse(String(patches[0]!.init!.body))).toEqual({
      tags: ['mentor', 'new feature'],
    });
    expect(portal.posts.at(-1)!.tags).toEqual([ROLE_TAGS.mentor, TYPE_TAGS.newFeature]);
  });

  it('PATCH answering with no post: the tags are read back from the post, not its answer', async () => {
    portal.patchBare = true;
    const res = await create(
      send('/api/help/requests?role=mentee', 'POST', { title: 'Read back', ...PICK }),
    );
    expect(res.status).toBe(201);
    expect(portal.posts.at(-1)!.tags).toEqual([ROLE_TAGS.mentee, TYPE_TAGS.newFeature]);
    const readBack = calls.filter(
      (c) => (c.init?.method ?? 'GET') === 'GET' && /\/posts\/rNew\d+$/.test(c.url.pathname),
    );
    expect(readBack).toHaveLength(1);
    expect((readBack[0]!.init as { next?: { revalidate: number } }).next?.revalidate).toBe(0);
  });

  it('a type with no tag on the portal yet: the role tag alone, the type left out', async () => {
    const res = await create(
      send('/api/help/requests?role=mentee', 'POST', {
        title: 'Faster pages',
        type: 'Improvement',
        area: 'App',
      }),
    );
    expect(res.status).toBe(201);
    expect(portal.posts.at(-1)!.tags).toEqual([ROLE_TAGS.mentee]);
  });

  it('a portal that takes tag ids: names leave the role tag off, so ids are sent next', async () => {
    portal.tagsBy = 'ids';
    const res = await create(
      send('/api/help/requests?role=mentee', 'POST', { title: 'Bugs', ...PICK }),
    );
    expect(res.status).toBe(201);
    const patches = writes().filter((c) => c.init?.method === 'PATCH');
    expect(patches.map((c) => JSON.parse(String(c.init!.body)))).toEqual([
      { tags: ['mentee', 'new feature'] },
      { tags: [ROLE_TAGS.mentee, TYPE_TAGS.newFeature] },
    ]);
    expect(portal.posts.at(-1)!.tags).toEqual([ROLE_TAGS.mentee, TYPE_TAGS.newFeature]);
  });

  it('the role tag can’t be set: the request is deleted (nobody would see it) → 502', async () => {
    const before = portal.posts.length;
    portal.tags = {};
    const res = await create(
      send('/api/help/requests?role=mentee', 'POST', { title: 'Lost', ...PICK }),
    );
    expect(res.status).toBe(502);
    expect(portal.posts).toHaveLength(before);
    expect(writes().some((c) => c.init?.method === 'DELETE')).toBe(true);
    expect(Object.values(portal.votes).flat()).toEqual([]);
  });

  it('a type or area the role isn’t offered, or no role → 400, nothing sent', async () => {
    for (const [q, body] of [
      ['?role=mentor', { title: 'Credits', type: 'Bug', area: 'Credits' }],
      ['?role=mentee', { title: 'Calendar', type: 'Bug', area: 'Calendar' }],
      ['?role=mentee', { title: 'Feature', type: 'Feature', area: 'App' }],
      ['?role=mentee', { title: 'No area', type: 'Bug' }],
      ['', { title: 'No role', ...PICK }],
      ['?role=admin', { title: 'Admin', ...PICK }],
    ] as const)
      expect((await create(send(`/api/help/requests${q}`, 'POST', body))).status, q).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('in production: in no section', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    await create(
      send('/api/help/requests?role=mentee', 'POST', { title: 'Dark mode please', ...PICK }),
    );
    expect(portal.posts.at(-1)!.section_id).toBeNull();
  });

  it('a title under 2 characters → 400; five a day, then 429', async () => {
    expect(
      (await create(send('/api/help/requests?role=mentee', 'POST', { title: ' x ', ...PICK })))
        .status,
    ).toBe(400);
    for (let i = 0; i < 5; i++)
      expect(
        (
          await create(
            send('/api/help/requests?role=mentee', 'POST', { title: `Idea ${i}`, ...PICK }),
          )
        ).status,
      ).toBe(201);
    expect(
      (await create(send('/api/help/requests?role=mentee', 'POST', { title: 'One more', ...PICK })))
        .status,
    ).toBe(429);
  });
});

describe('similar requests', () => {
  it('requests like the title, in ProductLift’s order, only those shown here, at most two', async () => {
    portal.posts.push({
      id: 'rStage3',
      title: 'Third staging',
      tab_id: 17522,
      section_id: STAGING_TEST_SECTION_ID,
    });
    const res = await similar(get('/api/help/requests/similar?q=staging&role=mentee'));
    const body = (await res.json()) as FeatureRequestSimilar;
    expect(body.requests.map((r) => r.key)).toEqual(['rStage1', 'rStage2']);
    const real = (await (
      await similar(get('/api/help/requests/similar?q=dark&role=mentee'))
    ).json()) as FeatureRequestSimilar;
    expect(real.requests).toEqual([]);
  });

  it('under 3 letters → 400; signed out → 401', async () => {
    expect((await similar(get('/api/help/requests/similar?q=ab&role=mentee'))).status).toBe(400);
    h.member = null;
    expect((await similar(get('/api/help/requests/similar?q=staging&role=mentee'))).status).toBe(
      401,
    );
  });
});

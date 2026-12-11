// @vitest-environment node
import {
  DEFAULT_BASE_URL,
  MAX_PAGES,
  ProductLiftError,
  getPost,
  isPostKey,
  listComments,
  listPosts,
  listSections,
  plGet,
  productLiftConfigured,
  searchPosts,
  toPost,
} from './client';

const CACHE = { revalidate: 60, tags: ['help' as const] };
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });
const lastUrl = () => new URL(String(fetchMock.mock.calls.at(-1)![0]));

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('PRODUCTLIFT_API_KEY', 'test-key');
  vi.stubEnv('PRODUCTLIFT_BASE_URL', '');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('plGet', () => {
  it('no key: not configured, and nothing is sent', async () => {
    vi.stubEnv('PRODUCTLIFT_API_KEY', '  ');
    expect(productLiftConfigured()).toBe(false);
    await expect(plGet('/posts', {}, CACHE)).rejects.toMatchObject({ kind: 'not_configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the key as a Bearer, through the Data Cache with its tags, with a timeout', async () => {
    fetchMock.mockResolvedValueOnce(json({ data: [] }));
    await plGet('/posts', { tab: 'feedback', skip: 0, section: undefined }, CACHE);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(`${DEFAULT_BASE_URL}/posts?tab=feedback&skip=0`);
    expect(new Headers(init!.headers).get('authorization')).toBe('Bearer test-key');
    expect((init as { next?: unknown }).next).toEqual({ revalidate: 60, tags: ['help'] });
    expect(init!.signal).toBeInstanceOf(AbortSignal);
  });

  it('PRODUCTLIFT_BASE_URL: an https URL is used (trailing slash dropped); anything else is ignored', async () => {
    fetchMock.mockImplementation(async () => json({}));
    vi.stubEnv('PRODUCTLIFT_BASE_URL', 'https://help.example.test/api/v1/');
    await plGet('/tabs', {}, CACHE);
    expect(lastUrl().toString()).toBe('https://help.example.test/api/v1/tabs');
    for (const bad of ['http://help.example.test/api/v1', 'javascript:alert(1)', 'not a url']) {
      vi.stubEnv('PRODUCTLIFT_BASE_URL', bad);
      await plGet('/tabs', {}, CACHE);
      expect(lastUrl().toString(), bad).toBe(`${DEFAULT_BASE_URL}/tabs`);
    }
  });

  it.each([
    [404, 'not_found'],
    [429, 'rate_limited'],
    [500, 'upstream'],
    [401, 'upstream'],
  ] as const)('HTTP %i → %s', async (status, kind) => {
    fetchMock.mockResolvedValueOnce(json({}, status));
    await expect(plGet('/posts', {}, CACHE)).rejects.toMatchObject({ kind, status });
  });

  it('a 429 carries Retry-After', async () => {
    fetchMock.mockResolvedValueOnce(json({}, 429, { 'retry-after': '42' }));
    const e = await plGet('/posts', {}, CACHE).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ProductLiftError);
    expect((e as ProductLiftError).retryAfter).toBe(42);
  });

  it('unreachable, or a body that is not JSON', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(plGet('/posts', {}, CACHE)).rejects.toMatchObject({ kind: 'network' });
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 200 }));
    await expect(plGet('/posts', {}, CACHE)).rejects.toMatchObject({ kind: 'upstream' });
  });

  it('the key is never in an error message', async () => {
    vi.stubEnv('PRODUCTLIFT_API_KEY', 'secret-value-123');
    fetchMock.mockResolvedValueOnce(json({}, 500));
    const e = (await plGet('/posts', {}, CACHE).catch((x: unknown) => x)) as Error;
    expect(e.message).not.toContain('secret-value-123');
  });
});

describe('listPosts', () => {
  it('reads every page while hasMore, up to MAX_PAGES', async () => {
    let n = 0;
    fetchMock.mockImplementation(async () =>
      json({ data: [{ id: `k${++n}`, title: 'T' }], hasMore: true }),
    );
    const posts = await listPosts(
      { tab: 'feedback', orderBy: 'votes_count', direction: 'desc' },
      CACHE,
    );
    expect(posts).toHaveLength(MAX_PAGES);
    const skips = fetchMock.mock.calls.map(([u]) => new URL(String(u)).searchParams.get('skip'));
    expect(skips).toEqual(['0', '100', '200', '300', '400']);
    expect(lastUrl().searchParams.get('order_by')).toBe('votes_count');
    expect(lastUrl().searchParams.get('limit')).toBe('100');
  });

  it('stops at the last page, or at maxPages', async () => {
    fetchMock.mockResolvedValueOnce(json({ data: [{ id: 'k1' }], hasMore: false }));
    expect(await listPosts({ tab: 'x' }, CACHE)).toHaveLength(1);
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => json({ data: [{ id: 'k1' }], hasMore: true }));
    expect(await listPosts({ tab: 'x', maxPages: 1 }, CACHE)).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('stops when a page adds nothing new (an endpoint that ignores skip)', async () => {
    fetchMock.mockImplementation(async () => json({ data: [{ id: 'k1' }], hasMore: true }));
    expect(await listPosts({ tab: 'x' }, CACHE)).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('passes section and tag filters', async () => {
    fetchMock.mockResolvedValueOnce(json({ data: [] }));
    await listPosts({ tab: 'knowledge-base', section: 26321, tagId: 'tag-1' }, CACHE);
    expect(lastUrl().searchParams.get('section')).toBe('26321');
    expect(lastUrl().searchParams.get('tag_id')).toBe('tag-1');
  });
});

describe('toPost', () => {
  it('reads the fields we use, from GET /posts/{key}', () => {
    expect(
      toPost({
        id: 'm2Arlv',
        title: 'T',
        description: '<p>d</p>',
        description_short: 'd',
        votes_count: 3,
        status: { id: 34285, tab_id: 17740 },
        section_id: null,
        categories: [{ id: 20561 }],
        tags: [{ id: 'tag-1' }, 'tag-2'],
        is_published: true,
        tab_id: 17740,
        moderation_status: 'approved',
      }),
    ).toMatchObject({
      key: 'm2Arlv',
      statusId: 34285,
      tabId: 17740,
      sectionId: null,
      categoryIds: [20561],
      tags: ['tag-1', 'tag-2'],
      published: true,
      moderation: 'approved',
      votes: 3,
    });
  });

  it('the list shape: portal_post_key, status_id, 0/1 published, no tags', () => {
    expect(
      toPost({ portal_post_key: 'k', status_id: 34285, is_published: 0, votes_count: '4' }),
    ).toMatchObject({ key: 'k', statusId: 34285, published: false, tags: [], votes: 4 });
    expect(toPost({ id: 'k' })!.published).toBeNull();
  });

  it('never takes description_short: it is the description cut short with "...", not a summary', () => {
    const post = toPost({ id: 'k', description: '<p>Long text</p>', description_short: 'Long...' });
    expect(post).not.toHaveProperty('excerpt');
    expect(Object.values(post!)).not.toContain('Long...');
  });

  it('no key, no post', () => {
    expect(toPost({ title: 'x' })).toBeNull();
    expect(toPost(null)).toBeNull();
  });
});

describe('the other reads', () => {
  it('getPost: only a ProductLift key shape reaches the path', async () => {
    await expect(getPost('../tabs', CACHE)).rejects.toMatchObject({ kind: 'not_found' });
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(json({ data: { id: 'abc' } }));
    expect((await getPost('abc', CACHE)).key).toBe('abc');
    expect(lastUrl().pathname).toBe('/api/v1/posts/abc');
    fetchMock.mockResolvedValueOnce(json({ data: null }));
    await expect(getPost('abc', CACHE)).rejects.toMatchObject({ kind: 'not_found' });
  });

  it('isPostKey', () => {
    expect(isPostKey('m2Arlv')).toBe(true);
    for (const k of ['', 'a/b', 'a.b', '%2e', 'x'.repeat(33)]) expect(isPostKey(k), k).toBe(false);
  });

  it('searchPosts: keys in ProductLift order, on one board', async () => {
    fetchMock.mockResolvedValueOnce(
      json({ data: [{ portal_post_key: 'b' }, { portal_post_key: 'a' }, {}] }),
    );
    expect(await searchPosts({ query: 'dark mode', tabId: 22376, limit: 20 }, CACHE)).toEqual([
      'b',
      'a',
    ]);
    expect(lastUrl().searchParams.get('q')).toBe('dark mode');
    expect(lastUrl().searchParams.get('tab_id')).toBe('22376');
  });

  it('listComments and listSections read every page while hasMore', async () => {
    fetchMock
      .mockResolvedValueOnce(json({ data: [{ id: 1, comment: 'a' }], hasMore: true }))
      .mockResolvedValueOnce(json({ data: [{ id: 2, comment: 'b' }], hasMore: false }));
    expect((await listComments('abc', CACHE)).map((c) => c.id)).toEqual(['1', '2']);
    expect(lastUrl().searchParams.get('skip')).toBe('100');
    fetchMock
      .mockResolvedValueOnce(json({ data: [{ id: 26321, title: 'A' }], hasMore: true }))
      .mockResolvedValueOnce(json({ data: [{ id: 26322, title: 'B' }] }));
    expect((await listSections(22376, CACHE)).map((s) => s.id)).toEqual([26321, 26322]);
    expect(lastUrl().searchParams.get('tab_id')).toBe('22376');
  });

  it('listComments: author, moderation and replies', async () => {
    await expect(listComments('a/b', CACHE)).rejects.toMatchObject({ kind: 'not_found' });
    fetchMock.mockResolvedValueOnce(
      json({
        data: [
          {
            id: 7,
            comment: 'plain',
            formatted_comment: '<p>html</p>',
            author: { name: 'Kemi', role: 'member' },
            parent_id: 3,
            moderation_status: null,
            created_at: '2026-12-01T00:00:00Z',
          },
          { comment: 'no id' },
        ],
      }),
    );
    expect(await listComments('abc', CACHE)).toEqual([
      {
        id: '7',
        comment: '<p>html</p>',
        authorName: 'Kemi',
        authorRole: 'member',
        moderation: null,
        parentId: '3',
        createdAt: '2026-12-01T00:00:00Z',
      },
    ]);
  });

  it('listSections: hidden flag, one object or a list', async () => {
    fetchMock.mockResolvedValueOnce(
      json({ data: { id: 1, tab_id: 2, title: 'S', is_hidden_for_users: true } }),
    );
    expect(await listSections(2, CACHE)).toEqual([
      { id: 1, tabId: 2, title: 'S', description: '', hidden: true },
    ]);
    expect(lastUrl().searchParams.get('tab_id')).toBe('2');
  });
});

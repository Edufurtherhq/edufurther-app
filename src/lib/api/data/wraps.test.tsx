import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import {
  goodnessLetter,
  MOCK_WRAP_KEY,
  muhammadLetter,
  wrapsCurrentFixture,
  wrapStateFixture,
} from '@/lib/api/mock/wraps';
import { keys } from './keys';
import { PROBLEM_READ_ONLY } from './previewMiddleware';

const h = vi.hoisted(() => ({
  GET: vi.fn(),
  PATCH: vi.fn(),
  PUT: vi.fn(),
  POST: vi.fn(),
  previewing: false,
}));
vi.mock('./http', () => ({ api: { GET: h.GET, PATCH: h.PATCH, PUT: h.PUT, POST: h.POST } }));
vi.mock('./previewStore', async (original) => ({
  ...(await original<typeof import('./previewStore')>()),
  isPreviewing: () => h.previewing,
}));
vi.mock('./session', () => ({
  useSession: () => ({ status: 'present', userId: 'me' }),
  sessionKey: () => 'me',
}));

const {
  publicQuoteByline,
  localStatePatch,
  toPublicQuote,
  toWrapEdition,
  toWrapLetter,
  usePatchWrapState,
  usePutWrapGoals,
  useSealWrapLetter,
  useWrapLetter,
  useWrapsCurrent,
} = await import('./wraps');

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) });
const fail = (status: number, error: unknown = {}) => ({
  error,
  response: new Response(null, { status }),
});

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

/** The letter and /current as a page would have them cached. */
function seed(letter = goodnessLetter()) {
  client.setQueryData(keys.wraps.letter(MOCK_WRAP_KEY, 'me'), toWrapLetter(letter));
  client.setQueryData(
    keys.wraps.current('me'),
    wrapsCurrentFixture([letter]).editions.map((e) => ({
      key: e.key,
      kind: e.kind,
      year: e.year,
      designVersion: e.design_version,
      entryBanner: e.entry_banner,
      platformWrap: e.platform_wrap,
      platformPublicLink: e.platform_public_link,
      hasLetter: e.has_letter,
      sealed: e.sealed,
      sealedAt: e.sealed_at,
      bannerDismissed: e.banner_dismissed,
      banner: null,
    })),
  );
}
const cachedState = () =>
  client.getQueryData<ReturnType<typeof toWrapLetter>>(keys.wraps.letter(MOCK_WRAP_KEY, 'me'))
    ?.state;
const cachedEdition = () =>
  client.getQueryData<{ key: string; sealed: boolean; bannerDismissed: boolean }[]>(
    keys.wraps.current('me'),
  )?.[0];

beforeEach(() => {
  for (const f of [h.GET, h.PATCH, h.PUT, h.POST]) f.mockReset();
  h.previewing = false;
  client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } });
});

describe('useWrapsCurrent', () => {
  it('skips an edition kind this build does not know', async () => {
    const current = wrapsCurrentFixture([goodnessLetter()]);
    const unknown = { ...current.editions[0]!, key: 'x', kind: 'mentee_letter' as never };
    h.GET.mockResolvedValue(ok({ editions: [...current.editions, unknown] }));
    const { result } = renderHook(() => useWrapsCurrent('me'), { wrapper });
    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(result.current.data?.map((e) => e.key)).toEqual(['mentor_2026']);
  });

  it('maps the editions', async () => {
    h.GET.mockResolvedValue(ok(wrapsCurrentFixture([goodnessLetter()])));
    const { result } = renderHook(() => useWrapsCurrent('me'), { wrapper });
    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(h.GET).toHaveBeenCalledWith('/api/v1/wraps/current', expect.any(Object));
    expect(result.current.data?.[0]).toMatchObject({
      key: 'mentor_2026',
      kind: 'mentor_letter',
      designVersion: 'v2',
      hasLetter: true,
      sealed: false,
      // Goodness is a v1 letter: no archetype key, so the banner has none.
      banner: { firstName: 'Goodness', archetypeKey: null, archetypeIcon: 'anchor' },
    });
  });

  it('reads the v2 banner: its archetype key, nulls with no archetype, and no key from an older server', () => {
    const base = wrapsCurrentFixture([goodnessLetter()]).editions[0]!;
    const withKey = { ...base, banner: { ...base.banner!, archetype_key: 'pathfinder' } };
    expect(toWrapEdition(withKey).banner).toMatchObject({
      archetypeKey: 'pathfinder',
      archetypeIcon: 'anchor',
    });
    const none = {
      ...base,
      banner: { ...base.banner!, archetype_key: null, archetype_icon: null },
    };
    expect(toWrapEdition(none).banner).toMatchObject({ archetypeKey: null, archetypeIcon: null });
    // A server before backend #794 sends no key at all.
    const { archetype_key: _gone, ...older } = base.banner!;
    expect(toWrapEdition({ ...base, banner: older } as typeof base).banner).toMatchObject({
      archetypeKey: null,
      archetypeIcon: 'anchor',
    });
  });

  it('reads a 404 as no editions, not an error', async () => {
    h.GET.mockResolvedValue(fail(404));
    const { result } = renderHook(() => useWrapsCurrent('me'), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(result.current.error).toBeNull();
  });

  it('asks nothing without a viewer', () => {
    renderHook(() => useWrapsCurrent(null), { wrapper });
    expect(h.GET).not.toHaveBeenCalled();
  });
});

describe('useWrapLetter', () => {
  it('maps Goodness’s v2 letter: 14 scenes, the last one the letter', async () => {
    h.GET.mockResolvedValue(ok(goodnessLetter()));
    const { result } = renderHook(() => useWrapLetter(MOCK_WRAP_KEY, 'me'), { wrapper });
    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(h.GET).toHaveBeenCalledWith('/api/v1/wraps/{key}/me', {
      params: { path: { key: MOCK_WRAP_KEY } },
      signal: expect.any(AbortSignal),
    });
    const l = result.current.data!;
    expect(l.scenes).toEqual([
      'envelope',
      'member_since',
      'contents',
      'minutes',
      'reach',
      'consistency',
      'rhythm',
      'share',
      'topics',
      'rating',
      'archetype',
      'recap',
      'goals',
      'letter',
    ]);
    expect(l.edition.flags.slideSeconds).toBe(6);
    expect(l.figures.allTime).toEqual({ months: 27, mentees: 50, sessions: 96 });
    expect(l.figures.sharePct).toBe(33.6);
    expect(l.content.stamps.map((s) => s.name)).toEqual([
      'Founding mentor',
      'First Light',
      'Midweek Ally',
    ]);
    expect(result.current.none).toBe(false);
  });

  it('maps Muhammad’s v3 letter: Momentum instead of Consistency, no Share', () => {
    const l = toWrapLetter(muhammadLetter());
    expect(l.scenes).toHaveLength(13);
    expect(l.scenes).toContain('momentum');
    expect(l.scenes).not.toContain('consistency');
    expect(l.scenes).not.toContain('share');
    expect(l.carouselPages).toContain('topics');
    expect(l.figures.sharePct).toBeNull();
  });

  it('leaves out a scene this build doesn’t know', () => {
    const wire = goodnessLetter();
    wire.scenes = ['envelope', 'karaoke', 'letter'];
    expect(toWrapLetter(wire).scenes).toEqual(['envelope', 'letter']);
  });

  it('reads a 404 as "no wrap": nothing to render, not an error', async () => {
    h.GET.mockResolvedValue(fail(404));
    const { result } = renderHook(() => useWrapLetter(MOCK_WRAP_KEY, 'me'), { wrapper });
    await waitFor(() => expect(result.current.none).toBe(true));
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('reports any other failure as an error, not "no wrap"', async () => {
    h.GET.mockResolvedValue(fail(500));
    const { result } = renderHook(() => useWrapLetter(MOCK_WRAP_KEY, 'me'), { wrapper });
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.none).toBe(false);
  });
});

describe('wrap writes', () => {
  it('PATCH state sends the snake_case body and caches the returned State', async () => {
    seed();
    const back = wrapStateFixture({
      first_opened_at: '2026-12-18T09:00:00Z',
      last_scene_key: 'minutes',
      banner_dismissed: true,
    });
    h.PATCH.mockResolvedValue(ok(back));
    const { result } = renderHook(() => usePatchWrapState(MOCK_WRAP_KEY), { wrapper });
    await act(() =>
      result.current.mutateAsync({
        lastSceneKey: 'minutes',
        quizAnswer: { sceneKey: 'minutes', answer: 1200 },
        bannerDismissed: true,
      }),
    );
    expect(h.PATCH).toHaveBeenCalledWith('/api/v1/wraps/{key}/me/state', {
      params: { path: { key: MOCK_WRAP_KEY } },
      body: {
        last_scene_key: 'minutes',
        quiz_answer: { scene_key: 'minutes', answer: 1200 },
        banner_dismissed: true,
      },
    });
    expect(cachedState()).toMatchObject({
      firstOpenedAt: '2026-12-18T09:00:00Z',
      lastSceneKey: 'minutes',
      bannerDismissed: true,
    });
    expect(cachedEdition()?.bannerDismissed).toBe(true);
  });

  it('PUT goals caches the server’s State with its P.S.', async () => {
    seed();
    const goals = { mentees: 30, hours: 50, sessions: 45 };
    h.PUT.mockResolvedValue(
      ok(wrapStateFixture({ goals, goals_set_at: '2026-12-18T09:05:00Z', ps: 'P.S. 30 mentees.' })),
    );
    const { result } = renderHook(() => usePutWrapGoals(MOCK_WRAP_KEY), { wrapper });
    await act(() => result.current.mutateAsync(goals));
    expect(h.PUT).toHaveBeenCalledWith('/api/v1/wraps/{key}/me/goals', {
      params: { path: { key: MOCK_WRAP_KEY } },
      body: goals,
    });
    expect(cachedState()).toMatchObject({ goals, ps: 'P.S. 30 mentees.' });
  });

  it('seal marks the letter and the /current edition sealed', async () => {
    seed();
    h.POST.mockResolvedValue(ok(wrapStateFixture({ sealed_at: '2026-12-18T09:10:00Z' })));
    const { result } = renderHook(() => useSealWrapLetter(MOCK_WRAP_KEY), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(cachedState()?.sealedAt).toBe('2026-12-18T09:10:00Z');
    expect(cachedEdition()?.sealed).toBe(true);
  });

  it('a refusal (422 out of limits) is an error, and the cache is untouched', async () => {
    seed();
    h.PUT.mockResolvedValue(fail(422, { title: 'Unprocessable Content' }));
    const { result } = renderHook(() => usePutWrapGoals(MOCK_WRAP_KEY), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({ mentees: 999, hours: 50, sessions: 45 }),
      ).rejects.toMatchObject({ status: 422 });
    });
    expect(cachedState()?.goals).toBeNull();
  });

  describe('in Preview as user', () => {
    beforeEach(() => {
      h.previewing = true;
    });

    it('sends nothing: goals and the seal stay local, the P.S. stays the server’s (none)', async () => {
      seed();
      const goals = { mentees: 30, hours: 50, sessions: 45 };
      const { result: g } = renderHook(() => usePutWrapGoals(MOCK_WRAP_KEY), { wrapper });
      await act(() => g.current.mutateAsync(goals));
      const { result: s } = renderHook(() => useSealWrapLetter(MOCK_WRAP_KEY), { wrapper });
      await act(() => s.current.mutateAsync());
      const { result: p } = renderHook(() => usePatchWrapState(MOCK_WRAP_KEY), { wrapper });
      await act(() => p.current.mutateAsync({ quizAnswer: { sceneKey: 'rhythm', answer: 3 } }));
      expect(h.PUT).not.toHaveBeenCalled();
      expect(h.POST).not.toHaveBeenCalled();
      expect(h.PATCH).not.toHaveBeenCalled();
      const state = cachedState()!;
      expect(state.goals).toEqual(goals);
      expect(state.goalsSetAt).not.toBeNull();
      expect(state.ps).toBeNull();
      expect(state.sealedAt).not.toBeNull();
      expect(state.firstOpenedAt).not.toBeNull();
      expect(cachedEdition()?.sealed).toBe(true);
    });

    it('with no letter cached (Home), "Remind me later" and the seal still change the edition', async () => {
      seed();
      client.removeQueries({ queryKey: keys.wraps.letter(MOCK_WRAP_KEY, 'me') });
      const { result: p } = renderHook(() => usePatchWrapState(MOCK_WRAP_KEY), { wrapper });
      await expect(act(() => p.current.mutateAsync({ bannerDismissed: true }))).resolves.toBeNull();
      expect(cachedEdition()?.bannerDismissed).toBe(true);
      const { result: s } = renderHook(() => useSealWrapLetter(MOCK_WRAP_KEY), { wrapper });
      await act(() => s.current.mutateAsync());
      expect(cachedEdition()?.sealed).toBe(true);
      expect(h.PATCH).not.toHaveBeenCalled();
      expect(h.POST).not.toHaveBeenCalled();
    });
  });

  it('a 403 read_only_view_as is a quiet local update only for a preview begun mid-call', async () => {
    seed();
    h.POST.mockImplementation(async () => {
      h.previewing = true;
      return fail(403, { type: PROBLEM_READ_ONLY, status: 403, code: 'read_only_view_as' });
    });
    const { result } = renderHook(() => useSealWrapLetter(MOCK_WRAP_KEY), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(result.current.isError).toBe(false);
    expect(cachedState()?.sealedAt).not.toBeNull();
  });

  it('the same 403 for a real mentor is an error, never a fake save', async () => {
    seed();
    h.POST.mockResolvedValue(
      fail(403, { type: PROBLEM_READ_ONLY, status: 403, code: 'read_only_view_as' }),
    );
    const { result } = renderHook(() => useSealWrapLetter(MOCK_WRAP_KEY), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toMatchObject({ status: 403 });
    });
    expect(cachedState()?.sealedAt).toBeNull();
  });

  it('two writes run in order: the later reply is the state kept', async () => {
    seed();
    const goals = { mentees: 30, hours: 50, sessions: 45 };
    let releasePut: () => void = () => {};
    h.PUT.mockImplementation(
      () =>
        new Promise((r) => {
          releasePut = () => r(ok(wrapStateFixture({ goals, goals_set_at: 'x', ps: 'P.S.' })));
        }),
    );
    h.PATCH.mockResolvedValue(
      ok(wrapStateFixture({ goals, goals_set_at: 'x', ps: 'P.S.', last_scene_key: 'letter' })),
    );
    const { result: g } = renderHook(() => usePutWrapGoals(MOCK_WRAP_KEY), { wrapper });
    const { result: p } = renderHook(() => usePatchWrapState(MOCK_WRAP_KEY), { wrapper });
    let a: Promise<unknown> = Promise.resolve();
    let b: Promise<unknown> = Promise.resolve();
    act(() => {
      a = g.current.mutateAsync(goals);
      b = p.current.mutateAsync({ lastSceneKey: 'letter' });
    });
    await waitFor(() => expect(h.PUT).toHaveBeenCalled());
    // The PATCH waits for the PUT (one scope), so it can't land first.
    expect(h.PATCH).not.toHaveBeenCalled();
    await act(async () => {
      releasePut();
      await Promise.all([a, b]);
    });
    expect(cachedState()).toMatchObject({ lastSceneKey: 'letter', ps: 'P.S.' });
  });

  it('any other 403 is an error', async () => {
    seed();
    h.POST.mockResolvedValue(fail(403, { type: 'about:blank' }));
    const { result } = renderHook(() => useSealWrapLetter(MOCK_WRAP_KEY), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toMatchObject({ status: 403 });
    });
    expect(cachedState()?.sealedAt).toBeNull();
  });
});

describe('localStatePatch (as BE #788)', () => {
  const base = toWrapLetter(goodnessLetter()).state;
  it('Remind me later alone does not mark the letter opened', () => {
    expect(localStatePatch(base, { bannerDismissed: true }, 'now').firstOpenedAt).toBeNull();
  });
  it('a scene marks it opened once, and keeps the first time', () => {
    const a = localStatePatch(base, { lastSceneKey: 'envelope' }, 't1');
    expect(a.firstOpenedAt).toBe('t1');
    expect(localStatePatch(a, { lastSceneKey: 'letter' }, 't2').firstOpenedAt).toBe('t1');
  });
});

describe('publicQuoteByline (PRD 32 guardrail)', () => {
  it('never shows a mentee’s first name on a public page', () => {
    const quotes = [goodnessLetter(), muhammadLetter()].flatMap(
      (l) => toWrapLetter(l).content.quotes,
    );
    expect(quotes.length).toBeGreaterThan(0);
    for (const q of quotes) {
      expect(q.firstName).toBeTruthy();
      const byline = publicQuoteByline(q);
      expect(byline).toBe('A mentee');
      expect(byline).not.toContain(q.firstName!);
    }
  });

  it('holds for the public payload too (first_name null)', () => {
    expect(publicQuoteByline({ firstName: null })).toBe('A mentee');
  });

  it('carousel page 7 takes the PM’s pick by id; an id not among the quotes is no quote', () => {
    const w = goodnessLetter();
    const picked = w.content.quotes[1]!;
    const l = toWrapLetter({
      ...w,
      content: { ...w.content, carousel_quote_review_id: picked.review_id },
    });
    expect(l.content.carouselQuote?.text).toBe(picked.text);
    expect(l.content.quotes[0]!.text).toBe(w.content.quotes[0]!.text);
    const none = toWrapLetter({
      ...w,
      content: { ...w.content, carousel_quote_review_id: 'gone' },
    });
    expect(none.content.carouselQuote).toBeNull();
  });

  it('a public quote carries no first name at all, only the byline', () => {
    const [q] = toWrapLetter(goodnessLetter()).content.quotes;
    const pub = toPublicQuote(q!);
    expect(pub).not.toHaveProperty('firstName');
    expect(pub.byline).toBe('A mentee');
    expect(JSON.stringify(pub)).not.toContain(q!.firstName!);
  });
});

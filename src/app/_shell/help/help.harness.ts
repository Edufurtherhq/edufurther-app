import type { HelpArticle, HelpArticleSummary, HelpIndex, HelpSearch } from '@/types/help';
import type { Remote } from '@/types/mentor';
import type { Viewer } from '@/types/mentor';

/** Help's tests (both Help screens, How this works): the viewer, the help hooks, what was tracked. */
export const h = {
  viewer: { kind: 'loading' } as Viewer,
  index: remote<HelpIndex>(null),
  search: remote<HelpSearch>(null),
  article: remote<HelpArticle>(null),
  searched: [] as { q: string; role: string | null }[],
  /** The article keys asked for, in order. */
  asked: [] as string[],
  tracked: [] as [string, unknown][],
};

export function remote<T>(data: T | null, over: Partial<Remote<T>> = {}): Remote<T> {
  return { data, isLoading: false, error: null, retry: vi.fn(), ...over };
}

export function member(isMentor: boolean): Viewer {
  return {
    kind: 'member',
    id: 'me',
    firstName: 'Ada',
    fullName: 'Ada Okeke',
    email: 'ada@example.org',
    initials: 'AO',
    isMentee: !isMentor,
    isApprovedMentor: isMentor,
    isMentor,
    completedSessions: 0,
    credits: null,
    timeZone: 'Africa/Lagos',
    bookingCounts: { pending: 0, upcoming: 0 },
  } as Viewer;
}

export const summary = (
  key: string,
  title: string,
  section: HelpArticleSummary['section'],
  views = 0,
): HelpArticleSummary => ({
  key,
  title,
  excerpt: `${title}, in short.`,
  section,
  views,
  draft: false,
});

export const INDEX: HelpIndex = {
  role: 'mentee',
  sections: [
    {
      slug: 'book',
      title: 'Booking a session',
      description: '',
      icon: 'event_available',
      articles: [
        summary('book1', 'Book a session', 'book', 90),
        summary('change', 'Change or cancel a booking', 'book', 40),
        summary('pending', 'What Pending means', 'book', 5),
        summary('expire', 'When a request expires', 'book', 1),
        summary('noshow', 'If someone doesn’t show up', 'book', 0),
      ],
    },
    {
      slug: 'credits',
      title: 'Credits',
      description: '',
      icon: 'toll',
      articles: [summary('credits1', 'How credits work', 'credits', 70)],
    },
    { slug: 'trouble', title: 'Troubleshooting', description: '', icon: 'build', articles: [] },
  ],
};

export function resetHarness() {
  h.viewer = member(false);
  h.index = remote(INDEX);
  h.search = remote<HelpSearch>(null);
  h.article = remote<HelpArticle>(null);
  h.searched = [];
  h.asked = [];
  h.tracked = [];
}

export const mocks = {
  appShell: () => ({
    MATCH_CALL_URL: 'https://cal.example/team',
    teamCallUrl: () => 'https://cal.example/team?name=Ada',
    useAppShell: () => ({
      viewer: h.viewer,
      member: h.viewer.kind === 'member' ? h.viewer : null,
    }),
  }),
  navigation: async (orig: () => Promise<object>) => ({
    ...(await orig()),
    useSearchParams: () => new URLSearchParams(window.location.search),
  }),
  help: () => ({
    useHelpIndex: (role: string | null) => (role ? h.index : remote(null, { isLoading: false })),
    useHelpSearch: (q: string, role: string | null) => {
      h.searched.push({ q, role });
      return q.length >= 2 ? h.search : remote(null);
    },
    useHelpArticle: (key: string, role: string | null) => {
      if (!role) return remote(null);
      if (h.asked.at(-1) !== key) h.asked.push(key);
      return h.article;
    },
  }),
  track: () => ({
    track: (name: string, props: unknown) => h.tracked.push([name, props]),
  }),
};

import type { IconName } from '@/components/atoms/Icon/iconNames';
import { plural } from './common';

/** The three Help pages (Design decisions 2026-12-10): one each, no tabs. */
export type HelpPage = 'help' | 'requests' | 'whatsnew';

/**
 * Where "Message the team" goes: a new tab for the team call, the mail app for
 * a `mailto:`. The page gets it from the contact helper, so it changes in one
 * place when support chat ships.
 */
export type HelpContact = { href: string; newTab: boolean };

/** HelpFooter.dc.html's cards, in its order. */
export const HELP_PAGES: readonly {
  page: HelpPage;
  title: string;
  icon: IconName;
  line: string;
  href: string;
}[] = [
  {
    page: 'help',
    title: 'Help centre',
    icon: 'menu_book',
    line: 'Step-by-step how-tos and short videos.',
    href: '/help',
  },
  {
    page: 'requests',
    title: 'Feature requests',
    icon: 'how_to_vote',
    line: 'Vote for what you want next, or ask for something new.',
    href: '/help/requests',
  },
  {
    page: 'whatsnew',
    title: 'What’s new',
    icon: 'campaign',
    line: 'Updates to EduFurther and what’s coming.',
    href: '/help/whats-new',
  },
];

/** Help.dc.html, HelpArticle.dc.html and HelpFooter.dc.html copy. */
export const HELP_COPY = {
  footer: {
    label: 'More help',
    message: 'Message the team',
    messageLine: 'Can’t find what you need? We’ll help.',
  },
  title: 'Help centre',
  subtitle: 'Step-by-step how-tos, with short videos for the trickier parts.',
  loading: 'Loading help',
  searchLabel: 'Search help',
  /** Rotated in the search field every 3 s (Plane Finder, BFM "Clarifying search types"). */
  placeholders: {
    mentee: [
      'Search help, like “book a session”',
      'Search help, like “how credits work”',
      'Search help, like “cancel a booking”',
    ],
    mentor: [
      'Search help, like “Google Calendar”',
      'Search help, like “weekly hours”',
      'Search help, like “decline a request”',
    ],
  },
  results: 'Search results',
  count: (n: number) => plural(n, 'article'),
  noneFound: 'No articles found',
  noResults: {
    title: (q: string) => `No results for “${q}”`,
    body: 'Try other words, or ask us. If it’s something EduFurther can’t do yet, request it as a feature.',
    request: 'Request a feature',
  },
  popular: 'Popular',
  topics: 'Browse by topic',
  includesVideo: ', includes a video',
  error: {
    title: 'Help isn’t loading right now',
    body: 'Check your connection and try again. You can still message the team below.',
    retry: 'Try again',
  },
  /** Ours, undesigned: the search failed (not "no results"). */
  searchError: {
    title: 'Search isn’t working right now',
    body: 'Try again, or browse the topics. You can still message the team.',
  },
  empty: {
    title: 'No articles yet',
    body: 'We’re writing them now. Message the team below if you need help sooner.',
  },
  /** The "How this works" panel (Help.dc.html `panel`). */
  panel: {
    /** The screens' button, and the dialog's name until the article's title is known. */
    title: 'How this works',
    openFull: 'Open in Help centre',
  },
  article: {
    breadcrumb: 'Breadcrumb',
    notFound: {
      title: 'We can’t find that article',
      body: 'It may have moved. Search the Help centre, or message the team below.',
      back: 'Go to the Help centre',
    },
    error: {
      title: 'This article isn’t loading right now',
      body: 'Check your connection and try again. You can still message the team below.',
    },
    play: (title: string, length: string | null) =>
      `Play video: ${title}${length ? `, ${length}` : ''}`,
    captionWithSteps: 'Captions on. No sound needed. The same steps are written below.',
    caption: 'Captions on. No sound needed.',
    /** Ours, undesigned: a clip that won't load. */
    videoFailed: 'This video won’t play right now. Try again later.',
    helpful: 'Was this helpful?',
    yes: 'Yes',
    no: 'No',
    thanksYes: 'Thanks for telling us.',
    thanksNo: 'Thanks. We’ll use this to improve the article. Want help now?',
    related: 'Related',
    relatedLabel: 'Related articles',
  },
} as const;

/** The guest gate on Help (ours, undesigned): the page's own subtitle says what's inside. */
export const HELP_GATE_COPY = {
  guestTitle: 'Log in to see the Help centre',
  guestDescription: HELP_COPY.subtitle,
} as const;

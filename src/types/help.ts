/** What /api/help answers with. No ProductLift names or ids: members see our words. */

/** Whose help a viewer sees. Admins read as the role they use the app as. */
export type HelpRole = 'mentee' | 'mentor';

/** Who a help section is for. */
export type HelpAudience = HelpRole | 'both';

/** Help centre sections, in the design's order (Help.dc.html). */
export type HelpSectionSlug =
  | 'start'
  | 'home'
  | 'settings'
  | 'page'
  | 'find'
  | 'types'
  | 'cal'
  | 'video'
  | 'book'
  | 'sessions'
  | 'messages'
  | 'credits'
  | 'apply'
  | 'account'
  | 'guide'
  | 'policies'
  | 'trouble';

/** Article body: server-sanitised HTML; a Mux link on its own line becomes a video. */
export type HelpBodyBlock = { kind: 'html'; html: string } | { kind: 'video'; playbackId: string };

export type HelpArticleSummary = {
  key: string;
  title: string;
  /** Plain text, for the list and search results. */
  excerpt: string;
  section: HelpSectionSlug;
  /** How often it was opened, for "Popular". */
  views: number;
  /** An unpublished post (dev/preview only, PRODUCTLIFT_INCLUDE_DRAFTS). */
  draft: boolean;
};

export type HelpSection = {
  slug: HelpSectionSlug;
  title: string;
  description: string;
  /** Material Symbols glyph name. */
  icon: string;
  articles: HelpArticleSummary[];
};

/** GET /api/help/sections?role= */
export type HelpIndex = { role: HelpRole; sections: HelpSection[] };

/** GET /api/help/articles/{key}?role= */
export type HelpArticle = {
  key: string;
  title: string;
  section: HelpSectionSlug;
  sectionTitle: string;
  body: HelpBodyBlock[];
  /**
   * The article's own "Related articles" list, in its order, taken out of the
   * body. A key may be another role's: the page keeps those in the viewer's index.
   */
  relatedKeys: string[];
  updatedAt: string | null;
  draft: boolean;
};

/** GET /api/help/search?q=&role= — the count is `results.length`. */
export type HelpSearch = { query: string; results: HelpArticleSummary[] };

export type FeatureRequestStatus = 'review' | 'planned' | 'progress' | 'shipped' | 'notnow';
export type FeatureRequestSort = 'top' | 'new';

export type FeatureRequest = {
  key: string;
  title: string;
  /** Plain text. */
  excerpt: string;
  status: FeatureRequestStatus;
  /** Our words for the status ("Under review", "Planned", ...). */
  statusLabel: string;
  /** The status pill's colour (the `Tag` tone), from the one ProductLift config. */
  statusTone: StatusTone;
  /** What kind of request (Bug, Improvement, New feature, Other), or null when none is set. */
  type: string | null;
  /** The product area (Sessions, Bookings…), or null when none is set. */
  category: string | null;
  votes: number;
  comments: number;
  createdAt: string | null;
};

/** GET /api/help/requests?sort=top|new&role= — the role's requests only. */
export type FeatureRequestList = { sort: FeatureRequestSort; requests: FeatureRequest[] };

export type FeatureRequestComment = {
  id: string;
  /** "Kemi O." for a member, "EduFurther team" for the team. */
  author: string;
  team: boolean;
  /** Plain text: render as text, never as HTML. */
  body: string;
  createdAt: string | null;
  /** A reply's parent comment. */
  parentId: string | null;
};

/** GET /api/help/requests/{key} */
export type FeatureRequestDetail = {
  request: FeatureRequest & { body: HelpBodyBlock[] };
  comments: FeatureRequestComment[];
  /** Votes and comments allowed on this request here (the staging rule). */
  writable: boolean;
};

/** GET /api/help/requests/votes — the requests this member has voted for. */
export type FeatureRequestVotes = { keys: string[] };

/** GET /api/help/requests/similar?q= — requests like a title being typed, most votes first. */
export type FeatureRequestSimilar = { query: string; requests: FeatureRequest[] };

/** POST /api/help/requests?role= — the member's new request (their vote counted). */
export type NewFeatureRequest = { title: string; details: string; type: string; area: string };

/** PUT or DELETE /api/help/requests/{key}/vote — where the member's vote stands now. */
export type FeatureRequestVote = { key: string; voted: boolean };

/** POST /api/help/requests/{key}/comments */
export type NewFeatureRequestComment = { body: string };

export type WhatsNewTag = 'new' | 'improved' | 'fixed';

/**
 * A status pill's colour: the `Tag` atom's status tones (blue, green, grey, quiet grey).
 * Every board's status maps to its label and tone in one place
 * (lib/vendor/productlift/config), so Feature requests and What's new can't
 * draw the same status two ways.
 */
export type StatusTone = 'progress' | 'success' | 'pending' | 'muted';

export type WhatsNewUpdate = {
  key: string;
  title: string;
  /** Plain text. */
  summary: string;
  tag: WhatsNewTag;
  tagLabel: string;
  tagTone: StatusTone;
  /** When it shipped (ISO). */
  date: string | null;
};

export type RoadmapLaneId = 'progress' | 'planned' | 'shipped';

export type RoadmapLane = {
  id: RoadmapLaneId;
  label: string;
  tone: StatusTone;
  items: { key: string; title: string; summary: string }[];
};

/** GET /api/help/whats-new — updates newest first; lanes in the design's order. */
export type WhatsNew = { updates: WhatsNewUpdate[]; lanes: RoadmapLane[] };

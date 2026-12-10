import type {
  FeatureRequestCategory,
  FeatureRequestStatus,
  HelpAudience,
  HelpRole,
  HelpSectionSlug,
  RoadmapLaneId,
  WhatsNewTag,
} from '@/types/help';

/**
 * ProductLift ids → our model, in one place (help build plan, ids verified on
 * the portal 2026-12-10). Board, status and category names in ProductLift are
 * never shown to members: every label they see is ours, from here.
 */

/** Boards: the id the posts carry, and the slug GET /posts filters on (`tab`). */
export const BOARDS = {
  requests: { id: 17522, slug: 'feedback' },
  roadmap: { id: 17706, slug: 'roadmap' },
  changelog: { id: 17740, slug: 'changelog' },
  help: { id: 22376, slug: 'knowledge-base' },
} as const;

/**
 * The hidden "Staging test" section on the Feedback board
 * (is_hidden_for_users). Preview and development share the production portal
 * and their key can write, so they only ever see and touch this section;
 * production never shows it and never writes to it. See `requestVisible`.
 */
export const STAGING_TEST_SECTION_ID = 26338;

/** Feature requests: Feedback and Roadmap statuses → our status. */
const REQUEST_STATUS: Record<number, FeatureRequestStatus> = {
  33667: 'review', // Gathering votes
  33668: 'review', // Under consideration
  34189: 'planned', // Sprint backlog
  34190: 'progress', // Doing
  34191: 'progress', // Review
  34192: 'shipped', // Done
};

export const REQUEST_STATUS_LABEL: Record<FeatureRequestStatus, string> = {
  review: 'Under review',
  planned: 'Planned',
  progress: 'In progress',
  shipped: 'Shipped',
  notnow: 'Not now',
};

/** An unknown status (a new one in ProductLift) reads as under review until it's mapped here. */
export function requestStatus(statusId: number | null): FeatureRequestStatus {
  return (statusId !== null && REQUEST_STATUS[statusId]) || 'review';
}

/** Only these two show; Custom (20561) and Integration (20560) are dropped from our UI. */
const REQUEST_CATEGORY: Record<number, FeatureRequestCategory> = {
  20558: 'bug',
  20559: 'feature',
};

export function requestCategory(categoryIds: number[]): FeatureRequestCategory | null {
  for (const id of categoryIds) if (REQUEST_CATEGORY[id]) return REQUEST_CATEGORY[id];
  return null;
}

/** Changelog statuses → What's new tags. */
const CHANGELOG_TAG: Record<number, WhatsNewTag> = {
  34285: 'new', // Added
  34287: 'improved', // Improved
  34286: 'fixed', // Fixed
};

export const WHATS_NEW_TAG_LABEL: Record<WhatsNewTag, string> = {
  new: 'New',
  improved: 'Improved',
  fixed: 'Fixed',
};

export function changelogTag(statusId: number | null): WhatsNewTag {
  return (statusId !== null && CHANGELOG_TAG[statusId]) || 'new';
}

/** Roadmap statuses → What's new "Coming next" lanes. */
const ROADMAP_LANE: Record<number, RoadmapLaneId> = {
  34189: 'planned', // Sprint backlog
  34190: 'progress', // Doing
  34191: 'progress', // Review
  34192: 'shipped', // Done
};

/** In the design's order (Whats new.dc.html). */
export const ROADMAP_LANES: { id: RoadmapLaneId; label: string }[] = [
  { id: 'progress', label: 'In progress' },
  { id: 'planned', label: 'Planned' },
  { id: 'shipped', label: 'Shipped recently' },
];

/** How many shipped items "Shipped recently" keeps. */
export const SHIPPED_RECENTLY = 5;

export function roadmapLane(statusId: number | null): RoadmapLaneId | null {
  return (statusId !== null && ROADMAP_LANE[statusId]) || null;
}

/** Knowledge base sections → our slug, Material icon and audience (Help.dc.html). */
type SectionConfig = { slug: HelpSectionSlug; icon: string; audience: HelpAudience };

export const HELP_SECTIONS: Record<number, SectionConfig> = {
  26321: { slug: 'start', icon: 'rocket_launch', audience: 'both' },
  26322: { slug: 'home', icon: 'dashboard', audience: 'both' },
  26323: { slug: 'settings', icon: 'manage_accounts', audience: 'both' },
  26324: { slug: 'page', icon: 'badge', audience: 'mentor' },
  26325: { slug: 'find', icon: 'travel_explore', audience: 'mentee' },
  26326: { slug: 'types', icon: 'category', audience: 'mentor' },
  26327: { slug: 'cal', icon: 'calendar_month', audience: 'mentor' },
  26328: { slug: 'video', icon: 'videocam', audience: 'mentor' },
  26329: { slug: 'book', icon: 'event_available', audience: 'both' },
  26330: { slug: 'sessions', icon: 'co_present', audience: 'both' },
  26331: { slug: 'messages', icon: 'chat', audience: 'both' },
  26332: { slug: 'credits', icon: 'toll', audience: 'mentee' },
  26333: { slug: 'apply', icon: 'school', audience: 'mentor' },
  26334: { slug: 'account', icon: 'lock', audience: 'both' },
  26335: { slug: 'guide', icon: 'diversity_3', audience: 'both' },
  26336: { slug: 'policies', icon: 'gavel', audience: 'both' },
  26337: { slug: 'trouble', icon: 'build', audience: 'both' },
};

/** Design order: the section ids ascend in it. */
export const HELP_SECTION_ORDER = Object.keys(HELP_SECTIONS)
  .map(Number)
  .sort((a, b) => a - b);

export function forAudience(audience: HelpAudience, role: HelpRole): boolean {
  return audience === 'both' || audience === role;
}

/** Role tags on each article (they come back on GET /posts/{key} only, not in lists). */
export const ROLE_TAGS = {
  mentee: 'c3cf654c-7eac-4f1d-b70a-4e08e11ae465',
  mentor: '796792ad-b639-4dd4-b451-4c8852f31a0d',
  both: 'bff3a8b4-fb53-4f30-b845-2a96c88aa12d',
} as const;

/** The tags that show an article to this role: its own, and "both". */
export function roleTags(role: HelpRole): string[] {
  return [ROLE_TAGS[role], ROLE_TAGS.both];
}

/** Read per call, so tests can set it: Vercel's own environment name. */
export function isProductionEnv(): boolean {
  return process.env.VERCEL_ENV === 'production';
}

/**
 * Unpublished posts (articles drafted for review) show only where
 * PRODUCTLIFT_INCLUDE_DRAFTS is "true": development and preview. Production
 * reads published posts only.
 */
export function includeDrafts(): boolean {
  return process.env.PRODUCTLIFT_INCLUDE_DRAFTS === 'true';
}

/**
 * The staging rule for Feature requests. Production shows everything but the
 * staging section; every other environment (preview, development, local,
 * tests) shows that section only, since they share the production portal.
 */
export function requestVisible(sectionId: number | null): boolean {
  return isProductionEnv()
    ? sectionId !== STAGING_TEST_SECTION_ID
    : sectionId === STAGING_TEST_SECTION_ID;
}

/**
 * Votes and comments: allowed only where the request is visible under the
 * staging rule. Outside production that is the staging section alone; the
 * write routes (help PR 3) answer 403 for any other post before reaching
 * ProductLift. Production never writes to the staging section. Read here for
 * the detail's `writable`.
 */
export function requestWritable(sectionId: number | null): boolean {
  return requestVisible(sectionId);
}

/** The section a new request goes in (the create route, help PR 3): staging outside production. */
export function newRequestSectionId(): number | null {
  return isProductionEnv() ? null : STAGING_TEST_SECTION_ID;
}

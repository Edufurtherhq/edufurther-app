import type {
  FeatureRequestStatus,
  HelpAudience,
  HelpRole,
  HelpSectionSlug,
  RoadmapLaneId,
  StatusTone,
  WhatsNewTag,
} from '@/types/help';
import type { RequestArea, RequestType } from '@/lib/config/help';

/** ProductLift ids → our model (verified 2026-12-10). Members only ever see our labels. */

/** Boards: the id the posts carry, and the slug GET /posts filters on (`tab`). */
export const BOARDS = {
  requests: { id: 17522, slug: 'feedback' },
  roadmap: { id: 17706, slug: 'roadmap' },
  changelog: { id: 17740, slug: 'changelog' },
  help: { id: 22376, slug: 'knowledge-base' },
} as const;

/**
 * The hidden "Staging test" Feedback section. Preview/development share the production
 * portal with a key that writes, so they only touch this; production never does.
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

/** Each status's pill colour (Feature requests.dc.html and Whats new.dc.html `PILL`). */
export const REQUEST_STATUS_TONE: Record<FeatureRequestStatus, StatusTone> = {
  review: 'pending',
  planned: 'progress',
  progress: 'success',
  shipped: 'success',
  notnow: 'muted',
};

/** An unknown status (a new one in ProductLift) reads as under review until it's mapped here. */
export function requestStatus(statusId: number | null): FeatureRequestStatus {
  return (statusId !== null && REQUEST_STATUS[statusId]) || 'review';
}

/**
 * Feedback board categories → the area shown (a request's one category: the
 * API sets one per post, and PATCH replaces it, checked 2026-12-11).
 * Categories are portal-wide.
 */
export const REQUEST_AREA_IDS: Readonly<Record<number, RequestArea>> = {
  93334: 'Sessions',
  93335: 'Bookings',
  93336: 'Explore',
  93337: 'App',
  93338: 'Messages',
  93339: 'Profile',
  93340: 'Settings',
  93341: 'Credits',
  93350: 'Home',
  93351: 'Calendar',
  93352: 'Session types',
  93353: 'Integrations',
};

/** The category a new request's area is saved as. */
export function areaCategoryId(area: RequestArea): number {
  const id = Object.entries(REQUEST_AREA_IDS).find(([, a]) => a === area)?.[0];
  return Number(id);
}

/** A request's area, or null (none set, or only categories we don't show): no area line. */
export function requestArea(
  categoryIds: number[],
  areas: Readonly<Record<number, RequestArea>> = REQUEST_AREA_IDS,
): RequestArea | null {
  for (const id of categoryIds) if (areas[id]) return areas[id];
  return null;
}

/**
 * A request's type is saved as a tag (its one category holds the area), named
 * as below in lower case, as ProductLift stores tag names. The ids are read
 * from GET /tags, so a tag the team adds later needs no change here.
 */
export const REQUEST_TYPE_TAG: Readonly<Record<RequestType, string>> = {
  Bug: 'bug',
  Improvement: 'improvement',
  'New feature': 'new feature',
  Other: 'other',
};

/**
 * The type categories the team may set on the portal (Custom 20561 and
 * Integration 20560 stay ProductLift's own): read when a post has no type tag.
 */
export const REQUEST_TYPE_IDS: Readonly<Record<number, RequestType>> = {
  20558: 'Bug',
  93348: 'Improvement',
  20559: 'New feature',
  93349: 'Other',
};

/** A request's type from its categories, or null. */
export function requestTypeOf(categoryIds: number[]): RequestType | null {
  for (const id of categoryIds) if (REQUEST_TYPE_IDS[id]) return REQUEST_TYPE_IDS[id];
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

/** Whats new.dc.html `TAG`: New blue, Improved green, Fixed grey. */
export const WHATS_NEW_TAG_TONE: Record<WhatsNewTag, StatusTone> = {
  new: 'progress',
  improved: 'success',
  fixed: 'pending',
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
export const ROADMAP_LANES: { id: RoadmapLaneId; label: string; tone: StatusTone }[] = [
  { id: 'progress', label: 'In progress', tone: REQUEST_STATUS_TONE.progress },
  { id: 'planned', label: 'Planned', tone: REQUEST_STATUS_TONE.planned },
  { id: 'shipped', label: 'Shipped recently', tone: REQUEST_STATUS_TONE.shipped },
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

/**
 * Role tags on each article and feature request (they come back on GET
 * /posts/{key} only, not in lists). Names as ProductLift stores them.
 */
export const ROLE_TAGS = {
  mentee: 'c3cf654c-7eac-4f1d-b70a-4e08e11ae465',
  mentor: '796792ad-b639-4dd4-b451-4c8852f31a0d',
  both: 'bff3a8b4-fb53-4f30-b845-2a96c88aa12d',
} as const;
export const ROLE_TAG_NAMES = { mentee: 'mentee', mentor: 'mentor', both: 'both' } as const;

/** The tags that show an article to this role: its own, and "both". */
export function roleTags(role: HelpRole): string[] {
  return [ROLE_TAGS[role], ROLE_TAGS.both];
}

/** Read per call, so tests can set it: Vercel's own environment name. */
export function isProductionEnv(): boolean {
  return process.env.VERCEL_ENV === 'production';
}

/**
 * Outside production every member is a test account (staging holds test data only), and
 * ProductLift is one portal for both, so a user made from there is labelled: `test_user`
 * in its metadata, and the "Test users" group once PRODUCTLIFT_TEST_GROUP_ID names it
 * (groups are made in ProductLift's admin; its API can't). Production adds nothing.
 */
export function testUserFields(): Record<string, unknown> {
  if (isProductionEnv()) return {};
  const group = process.env.PRODUCTLIFT_TEST_GROUP_ID?.trim();
  return {
    segment_metadata: { env: 'staging', test_user: 'yes' },
    ...(group ? { group_ids: [group] } : {}),
  };
}

/** Drafts show only where PRODUCTLIFT_INCLUDE_DRAFTS is "true" (dev/preview). */
export function includeDrafts(): boolean {
  return process.env.PRODUCTLIFT_INCLUDE_DRAFTS === 'true';
}

/** The staging rule: production shows all but the staging section; elsewhere, only it. */
export function requestVisible(sectionId: number | null): boolean {
  return isProductionEnv()
    ? sectionId !== STAGING_TEST_SECTION_ID
    : sectionId === STAGING_TEST_SECTION_ID;
}

/**
 * Votes and comments follow the staging rule: the write routes (help PR 3) answer 403
 * for any other post before reaching ProductLift. Also the detail's `writable`.
 */
export function requestWritable(sectionId: number | null): boolean {
  return requestVisible(sectionId);
}

/** The section a new request goes in (the create route, help PR 3): staging outside production. */
export function newRequestSectionId(): number | null {
  return isProductionEnv() ? null : STAGING_TEST_SECTION_ID;
}

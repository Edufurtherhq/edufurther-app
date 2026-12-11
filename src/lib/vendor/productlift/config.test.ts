// @vitest-environment node
import {
  HELP_SECTIONS,
  HELP_SECTION_ORDER,
  REQUEST_STATUS_LABEL,
  ROADMAP_LANES,
  REQUEST_STATUS_TONE,
  WHATS_NEW_TAG_TONE,
  ROLE_TAGS,
  STAGING_TEST_SECTION_ID,
  changelogTag,
  forAudience,
  includeDrafts,
  newRequestSectionId,
  REQUEST_AREA_IDS,
  REQUEST_TYPE_IDS,
  REQUEST_TYPE_TAG,
  areaCategoryId,
  requestArea,
  requestTypeOf,
  requestStatus,
  requestVisible,
  requestWritable,
  roadmapLane,
  roleTags,
} from './config';
import { REQUEST_AREAS, REQUEST_AREAS_FOR, REQUEST_TYPES, requestChoice } from '@/lib/config/help';

afterEach(() => vi.unstubAllEnvs());

describe('status mapping: our words, never ProductLift’s', () => {
  it('feature requests', () => {
    expect(requestStatus(33667)).toBe('review');
    expect(requestStatus(33668)).toBe('review');
    expect(requestStatus(34189)).toBe('planned');
    expect(requestStatus(34190)).toBe('progress');
    expect(requestStatus(34191)).toBe('progress');
    expect(requestStatus(34192)).toBe('shipped');
    // A status added in ProductLift later reads as under review until mapped.
    expect(requestStatus(1)).toBe('review');
    expect(requestStatus(null)).toBe('review');
    expect(REQUEST_STATUS_LABEL).toEqual({
      review: 'Under review',
      planned: 'Planned',
      progress: 'In progress',
      shipped: 'Shipped',
      notnow: 'Not now',
    });
    expect(REQUEST_STATUS_TONE).toEqual({
      review: 'pending',
      planned: 'progress',
      progress: 'success',
      shipped: 'success',
      notnow: 'muted',
    });
    expect(WHATS_NEW_TAG_TONE).toEqual({ new: 'progress', improved: 'success', fixed: 'pending' });
    // A lane wears its status's pill.
    expect(ROADMAP_LANES.map((l) => l.tone)).toEqual(['success', 'progress', 'success']);
  });

  it('areas: the first mapped category; Bug, Feature, Custom and Integration never show', () => {
    const areas = { 901: 'Sessions', 902: 'App' } as const;
    expect(requestArea([20559, 902], areas)).toBe('App');
    expect(requestArea([901, 902], areas)).toBe('Sessions');
    expect(requestArea([20558, 20559, 20560, 20561], areas)).toBeNull();
    expect(requestArea([], areas)).toBeNull();
    for (const id of [20558, 20559, 20560, 20561]) expect(REQUEST_AREA_IDS[id]).toBeUndefined();
    // Every area has exactly one category.
    expect(Object.values(REQUEST_AREA_IDS).sort()).toEqual([...REQUEST_AREAS].sort());
    expect(requestArea([20559, 93334])).toBe('Sessions');
    for (const area of REQUEST_AREAS) expect(REQUEST_AREA_IDS[areaCategoryId(area)]).toBe(area);
  });

  it('types: each a tag name in lower case, and a category the team may set', () => {
    expect(Object.keys(REQUEST_TYPE_TAG).sort()).toEqual([...REQUEST_TYPES].sort());
    for (const name of Object.values(REQUEST_TYPE_TAG)) expect(name).toBe(name.toLowerCase());
    expect(Object.values(REQUEST_TYPE_IDS).sort()).toEqual([...REQUEST_TYPES].sort());
    expect(requestTypeOf([93334, 20558])).toBe('Bug');
    expect(requestTypeOf([20561, 93334])).toBeNull();
  });

  it('the form’s choices: each role its own areas, checked on the server', () => {
    expect(REQUEST_AREAS_FOR.mentee).toContain('Explore');
    expect(REQUEST_AREAS_FOR.mentee).not.toContain('Calendar');
    expect(REQUEST_AREAS_FOR.mentor).toContain('Calendar');
    expect(REQUEST_AREAS_FOR.mentor).not.toContain('Credits');
    expect(REQUEST_AREAS_FOR.mentor).not.toContain('Explore');
    expect(requestChoice('mentee', 'Bug', 'Credits')).toEqual({ type: 'Bug', area: 'Credits' });
    expect(requestChoice('mentor', 'Bug', 'Credits')).toBeNull();
    expect(requestChoice('mentee', 'Feature', 'App')).toBeNull();
    expect(requestChoice('mentee', 'Bug', undefined)).toBeNull();
  });

  it('changelog: Added → New, Improved, Fixed', () => {
    expect(changelogTag(34285)).toBe('new');
    expect(changelogTag(34287)).toBe('improved');
    expect(changelogTag(34286)).toBe('fixed');
    expect(changelogTag(null)).toBe('new');
  });

  it('roadmap lanes', () => {
    expect([34189, 34190, 34191, 34192, 1].map(roadmapLane)).toEqual([
      'planned',
      'progress',
      'progress',
      'shipped',
      null,
    ]);
  });
});

describe('help sections', () => {
  it('17 sections, ids 26321..26337 in design order, each with an icon and audience', () => {
    expect(HELP_SECTION_ORDER).toEqual(Array.from({ length: 17 }, (_, i) => 26321 + i));
    expect(HELP_SECTION_ORDER.map((id) => HELP_SECTIONS[id]!.slug)).toEqual([
      'start',
      'home',
      'settings',
      'page',
      'find',
      'types',
      'cal',
      'video',
      'book',
      'sessions',
      'messages',
      'credits',
      'apply',
      'account',
      'guide',
      'policies',
      'trouble',
    ]);
    expect(HELP_SECTIONS[26324]).toEqual({ slug: 'page', icon: 'badge', audience: 'mentor' });
    expect(HELP_SECTIONS[26332]).toEqual({ slug: 'credits', icon: 'toll', audience: 'mentee' });
  });

  it('audience', () => {
    expect(forAudience('both', 'mentee')).toBe(true);
    expect(forAudience('mentor', 'mentor')).toBe(true);
    expect(forAudience('mentor', 'mentee')).toBe(false);
  });

  it('role tags: the role’s own and both', () => {
    expect(roleTags('mentee')).toEqual([ROLE_TAGS.mentee, ROLE_TAGS.both]);
    expect(roleTags('mentor')).toEqual([ROLE_TAGS.mentor, ROLE_TAGS.both]);
  });
});

describe('drafts', () => {
  it('only "true" reads drafts', () => {
    for (const v of ['', 'false', '1', 'TRUE']) {
      vi.stubEnv('PRODUCTLIFT_INCLUDE_DRAFTS', v);
      expect(includeDrafts(), v).toBe(false);
    }
    vi.stubEnv('PRODUCTLIFT_INCLUDE_DRAFTS', 'true');
    expect(includeDrafts()).toBe(true);
  });
});

describe('the staging rule (preview and development share the production portal)', () => {
  it('production: everything but the staging section; writes never target it', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(requestVisible(null)).toBe(true);
    expect(requestVisible(123)).toBe(true);
    expect(requestVisible(STAGING_TEST_SECTION_ID)).toBe(false);
    expect(requestWritable(null)).toBe(true);
    expect(requestWritable(STAGING_TEST_SECTION_ID)).toBe(false);
    expect(newRequestSectionId()).toBeNull();
  });

  it.each(['preview', 'development', ''])(
    'VERCEL_ENV=%j: the staging section only, for reads, new requests, votes and comments',
    (env) => {
      vi.stubEnv('VERCEL_ENV', env);
      expect(requestVisible(STAGING_TEST_SECTION_ID)).toBe(true);
      expect(requestVisible(null)).toBe(false);
      expect(requestVisible(123)).toBe(false);
      expect(requestWritable(STAGING_TEST_SECTION_ID)).toBe(true);
      expect(requestWritable(null)).toBe(false);
      expect(newRequestSectionId()).toBe(STAGING_TEST_SECTION_ID);
    },
  );

  it('the section is 26338', () => {
    expect(STAGING_TEST_SECTION_ID).toBe(26338);
  });
});

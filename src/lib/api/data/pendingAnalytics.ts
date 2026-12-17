import type { components } from '@/lib/api/generated/schema';

type Schemas = components['schemas'];

/**
 * Admin Analytics (PRD 31) wire shapes: every one now aliases the published
 * schema (the last, funnels and Behaviour, with backend #633). The names stay so
 * the mappers in adminAnalytics.ts read one vocabulary.
 */

/** A number and the same measure over the previous period (null: compare off, or a "now" number). */
export type WireMetric = Schemas['MetricRead'];

/** Shipped (backend #609): the published schema. */
export type WireAnalyticsWindow = Schemas['WindowRead'];

export type WireAnalyticsAlert = Schemas['AlertRead'];
export type WireAlertKey = WireAnalyticsAlert['key'];

type Section = { window: WireAnalyticsWindow; alerts: WireAnalyticsAlert[] };

/**
 * PENDING BACKEND (decision 383, backend #838 on development): minutes delivered
 * and the quarter and year targets. The backend always sends it; optional here
 * until the published spec carries it. Target, expected by now and on pace are
 * null in a year with no targets (all of 2026).
 */
export type WireMinutes = {
  delivered: WireMetric;
  series: { start: string; value: number; previous: number | null }[];
  quarter: {
    label: string;
    first: string;
    last: string;
    target: number | null;
    delivered: number;
    expected_by_now: number | null;
    on_pace: boolean | null;
  };
  year: {
    year: number;
    target: number | null;
    delivered: number;
    expected_by_now: number | null;
    on_pace: boolean | null;
  };
};

/** Shipped (backend #614): the published schemas from here to Supply. */
export type WireOverview = Schemas['AnalyticsOverviewRead'] & { minutes?: WireMinutes | null };
export type WireFeatureKey = WireOverview['features'][number]['key'];

/**
 * Shipped (backend #666, released in #668): `active_members` on the overview,
 * the role split, the weekly-active series and `history_from`. The headline
 * totals stay in `sub_tracks`.
 */
export type WireActiveMembers = Schemas['ActiveMembersRead'];

/** Acceptance, median reply and request expiry count decisions on requests only (a moved session going back for approval is not a second one). */
export type WireSessions = Schemas['AnalyticsSessionsRead'];
export type WireNoShowReason = NonNullable<WireSessions['top_no_show_reason']>['reason'];

export type WireSupply = Schemas['AnalyticsSupplyRead'];

/**
 * Shipped (backend #609). Since backend decision 308 there are no starter or
 * referral grants: a finished onboarding or a qualifying invite is a `level_up`.
 */
export type WireCredits = Schemas['AnalyticsCreditsRead'];
export type WireCreditSource = WireCredits['by_source'][number]['source'];

/** Shipped (backend #618). `by_stage` `not_set`: the session's type has no stage, or it has no type. */
export type WireGrowth = Schemas['AnalyticsGrowthRead'];
export type WireStageKey = WireGrowth['by_stage'][number]['key'];

/** Shipped (backend #633): the published schemas. Every rate is a percentage or null. */
export type WireFunnel = Schemas['AnalyticsFunnelRead'];

/**
 * Funnels v2 (backend decision 338, release handshake): each step's layer and
 * the figures beside the funnel. Optional here until the spec publishes them;
 * the intersection still type-checks once they're required.
 */
export type WireFunnelLayer = 'primary' | 'secondary';
export type WireFunnelFigure = {
  key: string;
  label: string;
  value: number | null;
  previous: number | null;
  unit: 'days' | 'percent';
};
export type WireFunnelV2 = Omit<WireFunnel, 'steps'> & {
  steps: (WireFunnel['steps'][number] & {
    layer?: WireFunnelLayer;
    /**
     * Median seconds from the step before (backend decision 351): null on the
     * first step, on outcome steps, and under 5 people. Absent before release.
     */
    median_seconds_from_previous?: number | null;
  })[];
  figures?: WireFunnelFigure[];
  /** Median seconds from the first step to the last path step (decision 351); null under 5 people. */
  median_seconds_to_complete?: number | null;
};
export type WireBehaviour = Schemas['AnalyticsBehaviourRead'];
/** Where a profile view came from; anything else is counted as `other`. The words are ours. */
export type WireProfileViewSource = WireBehaviour['profile_views_by_source'][number]['source'];

/** The section routes and what each returns. */
export type WireSections = {
  overview: WireOverview;
  sessions: WireSessions;
  supply: WireSupply;
  credits: WireCredits;
  growth: WireGrowth;
};

/** Pending: `minutes` on the overview (WireMinutes, above). */
export type PendingAnalyticsResponses = Record<never, never>;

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

/** Minutes delivered and the quarter and year targets (decision 383, backend #838). */
export type WireMinutes = Schemas['MinutesRead'];

/** Shipped (backend #614): the published schemas from here to Supply. */
export type WireOverview = Schemas['AnalyticsOverviewRead'];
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
 * Funnels v2 (backend decision 338, 351): each step's layer, its median time
 * from the step before, and the figures beside the funnel. Published.
 */
export type WireFunnelLayer = Schemas['FunnelLayer'];
export type WireFunnelFigure = Schemas['FunnelFigureRead'];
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

/** Nothing in Admin Analytics is pending any more. */
export type PendingAnalyticsResponses = Record<never, never>;

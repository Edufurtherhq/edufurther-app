import type { components } from '@/lib/api/generated/schema';
import type { RequestArea, RequestType } from '@/lib/config/help';
import type { TourTarget } from '@/lib/copy/whatsNew';
import type { CallReason } from '@/types/sessionCall';

type Schemas = components['schemas'];

/**
 * Every client event PRD 30 sends, and its properties: the one place an event
 * name is spelled. `track()` takes only these, so a misspelling can't open a
 * second, half-filled funnel.
 *
 * Names and properties match what the backend reads (edufurtherBE
 * `domain/analytics_behaviour.py` and `infra/clients/posthog_reader.py`,
 * confirmed with edufurtherbe-24 on 10 Nov). Change one and a funnel goes
 * empty; never rename a live event (add, run both, migrate, remove).
 *
 * Properties are ids, enums, counts and buckets only. Never an email, a name,
 * a phone number, message text, intake answers, search text (its length) or an
 * invite code (PRD 30, Privacy).
 */

/** Where a booking was opened from (`BookingLauncher` requires one). */
export type EntryPoint = Schemas['EntryPoint'];

/** Where a profile view came from; the backend counts anything else as `other`. */
export type ProfileViewSource =
  'explore' | 'home' | 'bookings' | 'messages' | 'similar_mentors' | 'invite_link' | 'direct';

export type BookingStep = 'type' | 'time' | 'questions';
export type MentorApplicationStep = 'about_you' | 'education' | 'hours';
export type Role = Schemas['PrimaryRole'];
/** Whose link: a mentor's profile, or an invite (names agreed with edufurtherbe-85, 11 Nov). */
export type ShareKind = 'mentor_profile' | 'invite';
/** How it left: the link copied (with its message), or the device's share sheet. */
export type ShareMethod = 'copy' | 'native';
/** What opened the install nudge: one of its three moments, the More menu, or the What's new tour's step. */
export type InstallTrigger = 'booking' | 'message' | 'onboarding' | 'menu' | 'tour';
/** How this device installs: the browser's prompt, or Safari's Share steps. */
export type InstallPlatform = 'android' | 'ios';
/** Whose version of a "What's new" tour. */
export type TourRole = 'mentee' | 'mentor';
/** A tour release's id, which is also its seen key (lib/copy/whatsNew): What's new or the Welcome tour. */
export type TourReleaseId = `whats-new:${string}` | `welcome:${string}`;
/** How someone reached the What's new page (`?from=` on the link; none is `direct`). */
export type WhatsNewEntry = 'menu' | 'floating' | 'footer' | 'card' | 'direct';

/** Where "Message the team" was pressed on a Help page. */
export type HelpContactPlace = 'empty_search' | 'article' | 'footer' | 'request_form';
/**
 * Where Help was opened from: the rail's account menu, the phone More sheet,
 * the corner Help button, or a screen's "How this works" (`how_this_works`).
 */
export type HelpEntry = 'account_menu' | 'more_sheet' | 'corner' | 'how_this_works';
/**
 * What was opened: one of Help's pages, Search help, the team call, a message
 * to the team, or (from "How this works") an article in the panel.
 */
export type HelpTarget =
  'centre' | 'search' | 'requests' | 'whats_new' | 'call' | 'message' | 'article';

/** How a mentor reached the wrap letter (PRD 32 wrap_entry_viewed). */
export type WrapEntry = 'banner' | 'email' | 'link' | 'home_link';

export type AnalyticsEvents = {
  /** One per navigation, from the router (track.ts), never from a screen. */
  $pageview: { route: string };

  // Sign-up and log-in: how many arrive, and can they get in?
  signup_started: { role?: Role };
  /** `is_migrated` only when this device already knows it (never asked of the server). */
  login_code_verified: { is_migrated?: boolean };
  login_code_failed: {
    reason: 'invalid' | 'expired' | 'rate_limited' | 'other';
    is_migrated?: boolean;
  };
  /** A Google sign-in came back: counted with `login_code_verified` as "code verified". */
  google_oauth_completed: Record<string, never>;

  // Onboarding: which step loses people?
  onboarding_step_completed: { role: Role; step: string };
  onboarding_completed: { role: Role };
  onboarding_abandoned: { role: Role; step: string };
  /** "Skip for now" on the mentee's matches (owner 2026-11-18): onboarding is already complete. */
  onboarding_matches_skipped: { match_count: number };

  /**
   * An invite link was opened and the invite resolved. No referrer id: who
   * invited whom lives in Postgres; signup_source=invite comes from
   * acquisition (decided 10 Nov).
   */
  invite_viewed: Record<string, never>;

  // Explore: where is demand unmet, and what sends people to profiles?
  // `source`: `link` when the address brought it (the landing page's search, a
  // shared link, a refresh or Back), `typed` once anything is changed here.
  mentor_search_performed: {
    query_length: number;
    filter_count: number;
    result_count: number;
    source: 'link' | 'typed';
  };
  mentor_profile_viewed: { source: ProfileViewSource };

  // Booking: which step and which surface lose bookings?
  booking_started: { entry_point: EntryPoint; is_guest: boolean };
  booking_step_completed: { step: BookingStep; entry_point: EntryPoint };
  booking_abandoned: { entry_point: EntryPoint; last_step: 'started' | BookingStep };
  /** The client half; the server sends its own with the session id (the funnel reads that one). */
  booking_requested: { entry_point: EntryPoint; session_type_id: string };

  // Mentor application: where do applicants drop?
  mentor_application_started: Record<string, never>;
  mentor_application_step_completed: { step: MentorApplicationStep };
  mentor_application_submitted: Record<string, never>;

  // New mentors: where do they stall before bookable?
  availability_set: Record<string, never>;
  session_type_created: Record<string, never>;
  conferencing_connected: Record<string, never>;
  calendar_connected: Record<string, never>;

  // Sessions: are no-shows caused by the product?
  session_join_clicked: { session_id: string; minutes_from_start: number };
  session_join_failed: { session_id: string };
  /** Move to Google Meet followed, the call not opening for someone (decision 392). Never the Meet link. */
  session_move_to_meet: { session_id: string };
  /** The call page (ADR 0016): Daily let them in. */
  session_call_joined: { session_id: string };
  /** The call page: why the call didn't start, by our reason code, never Daily's text. */
  session_call_error: { session_id: string; type: CallReason };
  /** The call page: one of Daily's load attempts failed and it tried the next (not a failure). */
  session_call_load_retry: { session_id: string };
  session_call_load_timeout: { session_id: string };
  /** The call page: no camera or join 12 s after the frame loaded, so our message stepped aside. */
  session_call_unblocked: { session_id: string };

  /** Feeds the messaging North Star. */
  // No conversation id: a pair key would hand the vendor the messaging graph (decided 10 Nov).
  message_sent: { is_first_in_conversation: boolean };

  /** Is the AI feature worth its cost? `outcome` is what the person did with the draft. */
  writing_assist_used: { field: string; mode: string; outcome: 'accepted' | 'discarded' };

  /**
   * A profile or invite link copied or shared (on success only; a dismissed
   * share sheet is not a share). Feeds the mentor adoption metric beside the
   * activation funnel, and invites shared for mentees; never a funnel step.
   */
  /** `own`: the sharer's own profile or invite (a visitor can share a mentor's profile too). */
  link_shared: { kind: ShareKind; method: ShareMethod; own: boolean };

  // Push reach.
  /**
   * A device's first launch of the installed app, on every platform (owner,
   * 2026-11-12; lib/analytics/install). `method` tells it from the earlier
   * Chromium-only `appinstalled` events, which carried none.
   */
  pwa_installed: { method: 'standalone_launch' };
  /**
   * The install nudge (lib/pwa/installPrompt, installNudge): what opened it, and how this
   * device installs. Accepted is Android's prompt answer only (on iPhone a
   * tap proves nothing; `pwa_installed` counts the launch); `how` tells the
   * sheet's close from a refused browser prompt.
   */
  install_nudge_shown: { trigger: InstallTrigger; platform: InstallPlatform };
  install_nudge_accepted: { trigger: InstallTrigger; platform: InstallPlatform };
  install_nudge_dismissed: {
    trigger: InstallTrigger;
    platform: InstallPlatform;
    how: 'closed' | 'prompt_dismissed';
  };
  push_permission_granted: Record<string, never>;

  // "What's new" tours (ADR 0014): who opens one, where they leave, who finishes.
  /** "Show me around" pressed (a replay from the menu included: `replay`). */
  tour_started: { release: TourReleaseId; role: TourRole; replay: boolean };
  /** A step shown: `step` counts from 1 among the steps this viewer got. */
  tour_step_viewed: { release: TourReleaseId; role: TourRole; step: number; target: TourTarget };
  /** Not now, Skip, Escape or the close: `step` 0 is the welcome. */
  tour_skipped: { release: TourReleaseId; role: TourRole; step: number };
  /** The done card closed: its button that leads on (`cta`), or Got it / Escape (`dismiss`). */
  tour_completed: { release: TourReleaseId; role: TourRole; action: 'cta' | 'dismiss' };

  // Help centre (PRD "Help centre, Ideas and What's new"): do members answer their own questions?
  /** A Help item picked from an entry point: which way in members use, and for what. */
  help_opened: { from: HelpEntry; to: HelpTarget; role: TourRole; article?: string };
  /** A search settled: its length and result count, never its text (owner, 2026-12-10). */
  help_searched: { query_length: number; result_count: number };
  /** `article` is the ProductLift post key, `section` its knowledge-base section id. */
  help_article_viewed: { article: string; section: string; role: TourRole; has_video: boolean };
  help_video_played: { article: string };
  help_article_rated: { article: string; helpful: boolean };
  /** Message the team pressed from Help: which place sent them. */
  help_contact_from_help: { where: HelpContactPlace };

  // What's new page (/help/whats-new): is anyone reading the updates, and from where?
  /** Once a visit, when the updates have loaded: `new_count` were new for this person. */
  whats_new_viewed: { entry_point: WhatsNewEntry; role: TourRole; new_count: number };

  // Feature requests (/help/requests): do members tell us what they need, and vote instead of repeating it?
  /** A request sent: whether it had details, how many similar ones were on screen, its type and area. */
  feature_request_submitted: {
    has_details: boolean;
    similar_shown: number;
    type: RequestType;
    area: RequestArea;
  };
  /** A vote cast or taken back, and where: the list, a request's page, or the form's similar ones. */
  feature_request_voted: { voted: boolean; source: 'list' | 'detail' | 'similar' };
  feature_request_commented: Record<string, never>;

  /** Error rate by screen: the rate, never the message. */
  request_failed: { route: string; status_bucket: '4xx' | '5xx' | 'network'; kind: string };

  // Year-end wrap (PRD 32 Metrics): who opens the letter, how far they read,
  // and what they take away. `edition` is the edition key ("mentor_2026").
  // wrap_goals_set and wrap_letter_sealed are server outcomes (outbox), not here.
  /** The banner, the email link or a plain link brought them to the letter. */
  wrap_entry_viewed: { edition: string; entry: WrapEntry };
  /**
   * A press on Home's banner or slim bar: open the letter, or "Remind me
   * later". The banner being seen is wrap_entry_viewed `entry: 'banner'`.
   */
  wrap_banner_clicked: {
    edition: string;
    surface: 'banner' | 'slim';
    action: 'open';
  };
  wrap_letter_opened: { edition: string };
  /** `position` counts from 1 in this mentor's own scene list. */
  wrap_scene_viewed: { edition: string; scene_key: string; position: number };
  wrap_quiz_answered: { edition: string; scene_key: string; correct: boolean };
  wrap_goals_skipped: { edition: string };
  wrap_letter_downloaded: { edition: string };
  /** One page shared on its own: the share sheet, the image saved, or saved with the link copied. */
  wrap_scene_shared: {
    edition: string;
    scene_key: string;
    method: 'share_sheet' | 'download' | 'copy';
  };
  /** Share opened the LinkedIn carousel board in the letter. */
  wrap_carousel_opened: { edition: string };
  wrap_carousel_downloaded: { edition: string };
  wrap_post_copied: { edition: string };
  /** The Card/Wide choice on a large screen changed (not sent in a preview). */
  wrap_layout_changed: { edition: string; layout: 'card' | 'wide' };
  wrap_platform_viewed: { edition: string; surface: 'in_app' | 'public' };
  wrap_platform_shared: { edition: string; method: 'share_sheet' | 'copy' };
  wrap_public_visit: { edition: string; ref_present: boolean };
};

export type AnalyticsEvent = keyof AnalyticsEvents;

/**
 * Set on identify, nothing else (PRD 30, Identity). The backend's role and
 * source breakdowns read these; it filters internal accounts itself.
 */
export type PersonProperties = {
  /**
   * The account's users.id, the same as the distinct id: PostHog's Persons list
   * shows its own internal id, so this is what the owner sets as the person's
   * display name and searches by (owner, 2026-11-12). An id, not personal data;
   * the backend's server events set the same name.
   */
  user_id: string;
  role: Role;
  signup_source?: Schemas['SignupSource'];
  signup_channel?: Schemas['SignupChannel'] | null;
  /** Once MeRead carries it (backend follow-up). */
  is_migrated?: boolean;
};

/**
 * Where a Daily call's iframe can load from (ADR 0016, 0017). Wildcards, as
 * Daily's CSP guide asks: the room's own subdomain is the backend's to choose
 * (call-token's room_url), and daily-js retries a failed load on two fallback
 * domains. No imports: next.config.ts loads this outside the `@/` alias.
 * scripts/review-page.mjs names the same three: a plain script can't import this.
 * Check the list against the guide when daily-js is upgraded:
 * https://docs.daily.co/guides/privacy-and-security/content-security-policy
 */
export const DAILY_FRAME_HOSTS = [
  'https://*.daily.co',
  'https://*.dailywebrtc.com',
  'https://*.dailywebrtc.net',
] as const;

/**
 * Our own Daily domain, the one production's rooms are on. Only
 * Permissions-Policy needs it: Chrome before 108 doesn't match wildcards there,
 * and would refuse the camera inside the call. The domain belongs to the Daily
 * account behind the backend's DAILY_API_KEY, so if that account changes,
 * change this too. Until then newer browsers still match the wildcard, and only
 * the older ones lose the camera. Staging is another Daily account (backend
 * go-live runbook, step 6), covered by the wildcard alone.
 */
export const DAILY_ROOM_ORIGIN = 'https://edufurther.daily.co';

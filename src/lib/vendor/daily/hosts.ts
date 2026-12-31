/**
 * Where a Daily call's iframe can load from (ADR 0016, 0017). Wildcards, as
 * Daily's CSP guide asks: the room's own subdomain is the backend's to choose
 * (call-token's room_url), and daily-js retries a failed load on two fallback
 * domains. No imports: next.config.ts loads this outside the `@/` alias.
 * Check the list against the guide when daily-js is upgraded:
 * https://docs.daily.co/guides/privacy-and-security/content-security-policy
 */
export const DAILY_FRAME_HOSTS = [
  'https://*.daily.co',
  'https://*.dailywebrtc.com',
  'https://*.dailywebrtc.net',
] as const;

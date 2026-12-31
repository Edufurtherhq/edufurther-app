/**
 * Where Mux serves from (ADR 0017). No imports: next.config.ts loads this
 * outside the `@/` alias.
 *
 * MUX_MEDIA_HOST is a wildcard because Mux's CSP guide asks for one: a clip's
 * playlist is on stream.mux.com, its segments on whichever CDN host Mux picks,
 * and an upload goes to a mux.com subdomain that depends on the region.
 * https://www.mux.com/docs/core/content-security-policy
 */
export const MUX_MEDIA_HOST = 'https://*.mux.com';

/** The small pictures the player shows over its timeline. */
export const MUX_IMAGE_HOST = 'https://image.mux.com';

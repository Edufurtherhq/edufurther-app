/**
 * Whether a configured server URL may be called: https, or plain http only to
 * this machine (local dev). BACKEND_URL and the PostHog hosts are checked with
 * it at build time. Relative imports only: next.config.ts loads its callers
 * outside the `@/` alias.
 */
export function isHttpsOrLocal(url: URL): boolean {
  return url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1';
}

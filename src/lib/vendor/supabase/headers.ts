/**
 * The two request headers the proxy (src/proxy.ts) hands the server render.
 * Apart from server.ts, so the root layout and the pages that read one don't
 * bring the Supabase SDK in with it.
 */

/**
 * Request header the proxy sets for the page render: the signed-in user's id,
 * or "none". A hint for which chrome to draw first (no wordmark-then-sidebar
 * swap on refresh), never an authorization claim: data calls carry their own
 * token. On every path the proxy runs on, it replaces or removes whatever a
 * client sent under this name; paths its matcher skips (e.g. ones with a dot)
 * can carry a client's own value, which only changes that client's chrome.
 */
export const SESSION_HINT_HEADER = 'x-ef-session';

/**
 * Request header carrying the access token the proxy just verified (and, if
 * needed, refreshed and saved), for the two requests that call the API on the
 * server: `/` and `/sessions/{id}/enter` (ADR 0009). Neither builds a Supabase
 * client: one there could refresh the token without being able to save the new
 * cookies, leaving the browser a rotated-out refresh token. Set only for those
 * paths; any client value is removed on every path.
 */
export const ACCESS_TOKEN_HEADER = 'x-ef-access-token';

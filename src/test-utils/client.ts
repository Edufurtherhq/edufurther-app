/**
 * What the generated client (openapi-fetch) resolves to, for tests that mock
 * `api.GET` and friends: `{ data, error, response }` with a real Response.
 */

/** A success: `data` (none for a 204), status 200 unless given. */
export const ok = (data?: unknown, status = 200, headers?: HeadersInit) => ({
  data,
  error: undefined,
  response: new Response(null, { status, headers }),
});

/** A failure: the problem body as `error` (an empty one unless given). */
export const fail = (status: number, error: unknown = {}, headers?: HeadersInit) => ({
  data: undefined,
  error,
  response: new Response(null, { status, headers }),
});

/** Either, by status: `data` on success, the whole problem body as `error` on a failure. */
export const res = (data: unknown, status = 200) =>
  status >= 400 ? fail(status, data ?? {}) : ok(data, status);

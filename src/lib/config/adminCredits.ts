/**
 * The most credits one admin grant may give (`POST /admin/credits`): the
 * monthly allowance (founder: 3). The API refuses more, it never clamps.
 */
export const ADMIN_GRANT_MAX = 3;

/** The most people one grant may name (`user_ids` maxItems); more is refused. */
export const ADMIN_GRANT_RECIPIENTS_MAX = 500;

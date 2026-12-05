import { ADMIN_GRANT_MAX } from './adminCredits';

/**
 * Admin Thank-you videos (`/admin/thank-you-videos` and its admin nav item,
 * decision 372) ships behind one flag until the backend routes are in the
 * published spec and live. Off, the page is not found and nothing links to it.
 *
 * Before turning it on: GET /api/v1/admin/thank-you-videos/{invite_id} (the
 * single row a deep link or Forward opens) needs backend #759 released. Until
 * then a link to a video outside the open tab says "couldn't find that video".
 */
export const ADMIN_THANK_YOU_LIVE = process.env.NEXT_PUBLIC_ADMIN_THANK_YOU_ENABLED === 'true';

/**
 * What the mentee of each approved video is given (owner, 2026-12-05): a
 * month's worth, the most one grant may give.
 */
export const THANK_YOU_GIFT_CREDITS = ADMIN_GRANT_MAX;

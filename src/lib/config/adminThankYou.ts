/**
 * Admin Thank-you videos (`/admin/thank-you-videos` and its admin nav item,
 * decision 372) ships behind one flag until the backend routes are in the
 * published spec and live. Off, the page is not found and nothing links to it.
 */
export const ADMIN_THANK_YOU_LIVE = process.env.NEXT_PUBLIC_ADMIN_THANK_YOU_ENABLED === 'true';

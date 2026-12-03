/**
 * The thank-you video upload (`/thank-you/{token}`, decision 372) ships behind
 * one flag until the backend is live. Off, the page is not found.
 */
export const THANK_YOU_UPLOAD_LIVE = process.env.NEXT_PUBLIC_THANK_YOU_UPLOAD_ENABLED === 'true';

/**
 * The thank-you video upload (`/thank-you/{token}`, decision 372; Thank You
 * Video.dc.html). A name the invite doesn't have falls back to "your mentor",
 * or is left out ("Hi Chiamaka," becomes no greeting), never "Hi ,".
 *
 * The copy says 60 seconds (owner); the check is the server's `max_seconds`.
 */
import { formatLongDay } from '@/lib/utils/format';
import { plural } from './common';

/** Sent with the upload: names the consent wording below. A new wording is a new version. */
export const THANK_YOU_CONSENT_VERSION = 'thank-you-2026-v1';

const mentorOr = (mentor: string | null) => mentor ?? 'your mentor';

export const THANK_YOU_COPY = {
  pageTitle: 'Send a thank-you video',
  loading: 'Loading',
  ask: {
    title: (mentor: string | null) => `Say thank you to ${mentorOr(mentor)}`,
    body: (mentee: string | null, mentor: string | null) =>
      `${mentee ? `Hi ${mentee}, record` : 'Record'} a short video, up to 60 seconds, about how ${mentorOr(mentor)} helped you. It means a lot to a mentor who gave their time.`,
    tipsLabel: 'Tips',
    tips: (mentor: string | null) => [
      `Say your name and what ${mentorOr(mentor)} helped you with.`,
      'Find a quiet spot with light on your face.',
      'One take is fine. It doesn’t need to be perfect.',
    ],
    pick: 'Record or choose a video',
    desktopHint: 'Easier on your phone? Open the email there to record one.',
    sendBy: (isoDate: string) => `Please send it by ${formatLongDay(isoDate)}.`,
  },
  review: {
    title: 'Ready to send?',
    uploadingTitle: 'Sending your video',
    previewLabel: 'Your video',
    /** Read before the chip's m:ss, so a screen reader hears what the number is. */
    lengthLabel: 'Length',
    /** Send's reason while the file's length is still being read. */
    checking: 'Checking your video…',
    play: 'Play your video',
    pause: 'Pause your video',
    tooLong: (length: string) =>
      `This video is ${length} long. Please choose one that’s 60 seconds or shorter.`,
    notVideo: 'That file isn’t a video. Please choose a video from your phone.',
    pickAnother: 'Choose another video',
    consent: (mentor: string | null) =>
      `I agree that EduFurther can show this video, with my first name and last initial, to ${mentorOr(mentor)}, and use it on the EduFurther website, social media and emails. I can ask for it to be removed at any time by emailing`,
    consentMissing: 'To send your video, tick the box above.',
    send: 'Send my video',
    retry: 'Try again',
    pickDifferent: 'Choose a different video',
  },
  uploading: {
    label: 'Uploading your video',
    keepOpen: 'Keep this page open until it’s done.',
    cancel: 'Cancel upload',
    /** Said by the live region at these points, not every percent. */
    milestone: (pct: number) => `Uploaded ${pct}%`,
    cancelled: 'Upload cancelled.',
  },
  problems: {
    failed:
      'Your video didn’t upload. Check your connection and try again. Your video is still on your phone.',
    rateLimited: (minutes: number | null) =>
      minutes
        ? `Too many tries in a short time. Please wait ${plural(minutes, 'minute')}, then try again.`
        : 'Too many tries in a short time. Please wait a few minutes, then try again.',
    unavailable: 'Video uploads aren’t working right now. Please try again later today.',
  },
  /** The host refused the last clip and deleted it (`upload_refusal`); the pick button follows. */
  refused: {
    tooLong: {
      title: 'That video is too long.',
      body: 'Please record or choose one that’s 60 seconds or shorter, then send it again.',
    },
    failed: {
      title: 'We couldn’t use that video.',
      body: 'We couldn’t get it ready to play. Please try again, or record a new one.',
    },
  },
  processing: {
    title: 'Uploaded. Getting it ready…',
    normal: 'This usually takes less than a minute.',
    slow: 'This is taking longer than usual. You can close this page, and we’ll email you when your video arrives. No email within the hour? Open your link again and send your video once more.',
  },
  done: {
    title: (mentee: string | null) => (mentee ? `Thank you, ${mentee}` : 'Thank you'),
    body: (mentor: string | null) =>
      `We got your video. Our team watches every video before sharing it with ${mentorOr(mentor)}.`,
  },
  /** The expired page's line (ErrorPage expired, `body`). */
  expired: 'Thank-you video links only work for a short time.',
  already: {
    title: 'We already have your video',
    body: (mentor: string | null) =>
      `Thanks again for saying thank you to ${mentorOr(mentor)}. There’s nothing more to do.`,
  },
  book: (mentor: string | null) => `Book another session with ${mentorOr(mentor)}`,
  dashboard: 'Go to my dashboard',
} as const;

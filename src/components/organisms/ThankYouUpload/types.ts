import type { ThankYouRefusal } from '@/lib/api/data/thankYou';

/** Who the thank-you is from and to, as the invite says (null: not given). */
export type ThankYouPeople = {
  mentee: string | null;
  mentor: string | null;
  /** The mentor's profile, for "Book another session with …"; null hides it. */
  mentorSlug: string | null;
  /** YYYY-MM-DD; null hides "Please send it by …". */
  sendBy: string | null;
};

/** The file chosen, as the review shows it. */
export type PickedVideo = {
  /** An object URL for the preview (the page mints and revokes it); null: nothing to play. */
  url: string | null;
  /** From the file's metadata; null while reading, or when it can't be read. */
  seconds: number | null;
  problem: 'notVideo' | 'tooLong' | null;
  /** Its length is still being read: Send waits (a too-long file must not slip through). */
  checking: boolean;
};

/** A refused send, as the design words it under the button. */
export type SendProblem =
  { kind: 'failed' } | { kind: 'rateLimited'; minutes: number | null } | { kind: 'unavailable' };

export type ThankYouStep =
  | { kind: 'loading' }
  /** `refusal`: the host refused the last clip; said above the pick button. */
  | { kind: 'ask'; refusal?: ThankYouRefusal | null }
  | {
      kind: 'review';
      video: PickedVideo;
      consent: boolean;
      /** Send was pressed without the box ticked. */
      consentMissing: boolean;
      problem: SendProblem | null;
    }
  | { kind: 'uploading'; video: PickedVideo; pct: number }
  | { kind: 'processing'; slow: boolean }
  | { kind: 'done' }
  | { kind: 'already' };

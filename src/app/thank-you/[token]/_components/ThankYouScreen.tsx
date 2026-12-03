'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { ErrorPage } from '@/components/organisms/ErrorPage/ErrorPage';
import {
  ThankYouUpload,
  type PickedVideo,
  type SendProblem,
  type ThankYouStep,
} from '@/components/organisms/ThankYouUpload/ThankYouUpload';
import { LogoFrame } from '@/components/templates/LogoFrame/LogoFrame';
import {
  thankYouProblem,
  useSendThankYouVideo,
  useThankYouInvite,
  type ThankYouProblem,
} from '@/lib/api/data/thankYou';
import { ERROR_PAGE } from '@/lib/copy/errorPage';
import { THANK_YOU_COPY } from '@/lib/copy/thankYou';
import { pickedVideoProblem } from '@/lib/utils/files';
import { focusIfShown } from '@/lib/utils/focus';
import { readVideoDuration } from '@/lib/utils/videoDuration';

/** Still `invited` this long after the PUT: the slow copy (the host may have refused the file). */
export const SLOW_AFTER_MS = 60_000;
/** Polling stops after this; the slow copy already says an email will follow. */
export const POLL_FOR_MS = 10 * 60_000;
/** A 429 or 503 without a Retry-After: Send comes back after this. */
export const BLOCKED_FALLBACK_MS = 60_000;

type Picked = PickedVideo & { file: File };
type Phase = 'idle' | 'uploading' | 'processing';

/** A refused send as the review words it; null: it isn't one (the page moves on instead). */
function sendProblem(p: ThankYouProblem): SendProblem | null {
  if (p.kind === 'rateLimited') return { kind: 'rateLimited', minutes: p.minutes };
  if (p.kind === 'unavailable') return { kind: 'unavailable' };
  if (p.kind === 'expired' || p.kind === 'alreadyReceived' || p.kind === 'cancelled') return null;
  return { kind: 'failed' };
}

/**
 * `/thank-you/{token}`: the only place that fetches. Reads the invite, holds
 * the picked file (its preview URL minted here and revoked on every change and
 * on leaving), sends it, then polls until the host has it or refuses it. The
 * token and the upload URL never reach the screen, a log or analytics.
 */
export function ThankYouScreen({ token }: { token: string }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [picked, setPicked] = useState<Picked | null>(null);
  const [consent, setConsent] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const [problem, setProblem] = useState<SendProblem | null>(null);
  const [pct, setPct] = useState(0);
  /** A send that found the link gone or the video already in. */
  const [ended, setEnded] = useState<'expired' | 'already' | null>(null);
  const [slow, setSlow] = useState(false);
  const [pollOver, setPollOver] = useState(false);
  /** Try again pressed on the load error: the page stays put, the button busy. */
  const [reloading, setReloading] = useState(false);

  const processing = phase === 'processing';
  const invite = useThankYouInvite(token, { poll: processing && !pollOver });
  const send = useSendThankYouVideo(token);
  // The host refused the clip (and deleted it): polling has stopped, and the
  // page goes back to asking, with the reason above the pick button. Set while
  // rendering, so the processing screen never shows a refused clip.
  if (processing && invite.data?.refusal) {
    setPhase('idle');
    setPicked(null);
    // Consent goes with each upload, and that clip is gone: ask again.
    setConsent(false);
  }
  const abort = useRef<AbortController | null>(null);
  const pickId = useRef(0);
  // Read from async callbacks: a length or a send answer that lands after the
  // page moved on (or left) changes nothing.
  const phaseNow = useRef<Phase>('idle');
  useEffect(() => {
    phaseNow.current = phase;
  }, [phase]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // The preview URL lives as long as its file is the one shown.
  const url = picked?.url ?? null;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  // Leaving mid-upload stops it.
  useEffect(() => () => abort.current?.abort(), []);

  // Closing or reloading mid-upload: the browser's own "Leave site?" prompt.
  // Plain beforeunload, not useLeaveGuard: that one speaks of unsaved changes
  // ("Discard your changes?"), and an upload isn't an edit to discard.
  const uploading = phase === 'uploading';
  useEffect(() => {
    if (!uploading) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [uploading]);

  // A 429 or 503 turns Send off; it comes back once the wait is over.
  const blockedFor =
    problem?.kind === 'rateLimited'
      ? (problem.minutes ?? 0) * 60_000 || BLOCKED_FALLBACK_MS
      : problem?.kind === 'unavailable'
        ? BLOCKED_FALLBACK_MS
        : null;
  useEffect(() => {
    if (blockedFor === null) return;
    const t = setTimeout(() => setProblem(null), blockedFor);
    return () => clearTimeout(t);
  }, [blockedFor, problem]);

  useEffect(() => {
    if (!processing) return;
    const toSlow = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    const toStop = setTimeout(() => setPollOver(true), POLL_FOR_MS);
    return () => {
      clearTimeout(toSlow);
      clearTimeout(toStop);
    };
  }, [processing]);

  const onFile = useCallback(
    (file: File) => {
      const id = ++pickId.current;
      const max = invite.data?.maxSeconds ?? 90;
      setProblem(null);
      setConsentMissing(false);
      if (pickedVideoProblem(file, null, max) === 'notVideo') {
        setPicked({ file, url: null, seconds: null, problem: 'notVideo', checking: false });
        return;
      }
      setPicked({
        file,
        url: URL.createObjectURL(file),
        seconds: null,
        problem: null,
        checking: true,
      });
      void readVideoDuration(file).then((seconds) => {
        // Late: another file was picked, the send began, or the page is gone.
        if (!alive.current || pickId.current !== id || phaseNow.current !== 'idle') return;
        setPicked((p) =>
          p && p.file === file
            ? { ...p, seconds, problem: pickedVideoProblem(file, seconds, max), checking: false }
            : p,
        );
      });
    },
    [invite.data?.maxSeconds],
  );

  const onSend = async () => {
    if (!picked || picked.problem || picked.checking) return;
    if (!consent) {
      setConsentMissing(true);
      return;
    }
    const ctrl = new AbortController();
    abort.current = ctrl;
    setProblem(null);
    setPct(0);
    setPhase('uploading');
    try {
      await send.mutateAsync({
        file: picked.file,
        onProgress: (n) => alive.current && setPct(n),
        signal: ctrl.signal,
      });
      if (!alive.current) return;
      setSlow(false);
      setPollOver(false);
      setPhase('processing');
    } catch (e) {
      if (!alive.current) return;
      const p = thankYouProblem(e);
      setPhase('idle');
      if (p.kind === 'expired') setEnded('expired');
      else if (p.kind === 'alreadyReceived') setEnded('already');
      else setProblem(sendProblem(p));
    } finally {
      if (abort.current === ctrl) abort.current = null;
    }
  };

  const onCancel = () => abort.current?.abort();

  // Reached mid-flow (a 404 on send): focus goes to the new page's title.
  useEffect(() => {
    if (ended !== 'expired') return;
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (!h1) return;
    h1.setAttribute('tabindex', '-1');
    focusIfShown(h1);
  }, [ended]);

  const expired = ended === 'expired' || (!invite.data && invite.problem?.kind === 'expired');
  if (expired) {
    return (
      <LogoFrame variant="landing">
        <ErrorPage type="expired" body={THANK_YOU_COPY.expired} actions={null} landmark />
      </LogoFrame>
    );
  }
  // A retry with no data drops the query back to pending; the error page stays
  // (Try again busy) rather than flashing the skeleton and losing focus.
  if (!invite.data && (invite.problem || (reloading && invite.retrying))) {
    return (
      <LogoFrame variant="landing">
        <ErrorPage
          type="serverError"
          landmark
          actions={
            <Button
              size="large"
              busy={reloading && invite.retrying}
              onClick={() => {
                setReloading(true);
                invite.retry();
              }}
            >
              {ERROR_PAGE.actions.retry}
            </Button>
          }
        />
      </LogoFrame>
    );
  }

  const data = invite.data;
  let step: ThankYouStep;
  if (!data) step = { kind: 'loading' };
  else if (processing)
    step = data.status === 'invited' ? { kind: 'processing', slow } : { kind: 'done' };
  else if (ended === 'already' || (data.status !== 'invited' && phase === 'idle'))
    step = { kind: 'already' };
  else if (picked && phase === 'uploading') step = { kind: 'uploading', video: picked, pct };
  else if (picked) step = { kind: 'review', video: picked, consent, consentMissing, problem };
  else step = { kind: 'ask', refusal: data.refusal };

  return (
    <LogoFrame variant="landing">
      <ThankYouUpload
        step={step}
        people={{
          mentee: data?.menteeFirstName ?? null,
          mentor: data?.mentorFirstName ?? null,
          mentorSlug: data?.mentorSlug ?? null,
          sendBy: data?.sendBy ?? null,
        }}
        onFile={onFile}
        onConsent={(checked) => {
          setConsent(checked);
          if (checked) setConsentMissing(false);
        }}
        onSend={() => void onSend()}
        onCancel={onCancel}
      />
    </LogoFrame>
  );
}

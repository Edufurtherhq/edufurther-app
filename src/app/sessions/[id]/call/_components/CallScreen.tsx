'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/atoms/Button/Button';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { SessionStatusPill } from '@/components/molecules/SessionStatusPill/SessionStatusPill';
import { BottomSheet } from '@/components/templates/BottomSheet/BottomSheet';
import { ConfirmDialog } from '@/components/templates/ConfirmDialog/ConfirmDialog';
import { FocusPage } from '@/components/templates/FocusPage/FocusPage';
import { lockedPageGate, memberGate, SESSION_GATE } from '@/app/_shell/MentorGate';
import { useBookingAnswers } from '@/lib/api/data/sessionAnswers';
import { useSessionRoom } from '@/lib/api/data/sessionRoom';
import { useViewer } from '@/lib/api/data/viewer';
import { CALL_COPY } from '@/lib/copy/session';
import { LIVE_NOW } from '@/lib/copy/sessionLive';
import { accessFor, memberHome } from '@/lib/utils/access';
import { formatTime, viewerZone } from '@/lib/utils/format';
import { presenceOf } from '@/lib/utils/presence';
import { FIRST_PAINT_ZONE, useDeviceTimeZone } from '@/lib/utils/useDeviceTimeZone';
import { useMediaQuery } from '@/lib/utils/useMediaQuery';
import { useNow } from '@/lib/utils/useNow';
import { useOnline } from '@/lib/utils/useOnline';
import {
  answersSub,
  answersTitle,
  guideTips,
  joiningClosedNote,
  lobbyTitle,
} from '../../_components/lobbyModel';
import { SessionLoadError } from '../../_components/SessionLoadError';
import joinStyles from '../../_components/SessionJoinScreen.module.css';
import { CallInfo } from './CallInfo';
import { CallLeft } from './CallLeft';
import { CallMessage, CallMessageActions } from './CallMessage';
import { callMessage } from './callModel';
import { useDailyCall } from './useDailyCall';
import styles from './CallScreen.module.css';

const BACK = { href: '/bookings', label: CALL_COPY.header.bookings };

/** By width, not pointer: a narrow desktop window gets the phone's layout too. */
const NARROW = '(max-width: 767px)';

const P = CALL_COPY.panel;

/** `/sessions/{id}/call`: an EduFurther video session's call, inside our page (ADR 0016). */
export function CallScreen({ id }: { id: string }) {
  const viewer = useViewer();
  const online = useOnline();
  const router = useRouter();
  const narrow = useMediaQuery(NARROW);
  const member = viewer.kind === 'member' ? viewer : null;
  const userId = member?.id ?? null;
  const deviceZone = useDeviceTimeZone() ?? FIRST_PAINT_ZONE;
  const timeZone = viewerZone(member?.timeZone, deviceZone);
  const access = accessFor(viewer);
  // The session read polls (15 s); none of it reaches the frame.
  const room = useSessionRoom(id, access.locked.has('Bookings') ? null : userId);
  const data = room.data;
  const gate =
    memberGate(viewer, `/sessions/${encodeURIComponent(id)}/call`, SESSION_GATE) ??
    lockedPageGate(access, 'Bookings');
  const isDaily = data?.booking.provider === 'daily';
  const frameRef = useRef<HTMLDivElement>(null);
  const call = useDailyCall({ sessionId: id, ready: !gate && isDaily, container: frameRef });
  const answers = useBookingAnswers(data ? id : null, userId ?? '', !!data);
  const now = useNow(!!data, 15_000);
  const panelId = useId();
  const [panelOpen, setPanelOpen] = useState(true);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [sheet, setSheet] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);

  // Not on EduFurther video (any more), or not open: the session page shows
  // the right way in, in its own words. Replace, so Back doesn't return here.
  const away =
    call.stage.kind === 'away'
      ? call.stage.to
      : data && !isDaily
        ? `/sessions/${encodeURIComponent(id)}`
        : null;
  useEffect(() => {
    if (away) router.replace(away);
  }, [away, router]);

  const title = data ? lobbyTitle(data) : null;
  useEffect(() => {
    if (title) document.title = `Call · ${title} · EduFurther`;
  }, [title]);

  const other = data?.booking.other;
  const view = callMessage(call.stage, {
    sessionId: id,
    otherFirst: other?.firstName ?? '',
    closedNote: data ? joiningClosedNote(data.booking, timeZone) : null,
  });
  // Starting and permission are said through a LiveRegion; failures stay
  // alerts on the message. Every branch below returns [region, page], so the
  // region stays mounted when the view swaps (Rejoin from the left screen) and
  // each new line is heard. On first load the same words are the page's heading.
  const spoken = view && !view.role ? [view.title, view.body].filter(Boolean).join('. ') : null;
  const region = <LiveRegion message={spoken ? { text: spoken, id: 1 } : null} />;
  // Try again and Rejoin unmount the button pressed: focus goes to the new
  // message's heading, not to the page body.
  const refocus = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const restart = () => {
    refocus.current = true;
    call.restart();
  };
  useEffect(() => {
    if (!refocus.current || !headingRef.current) return;
    refocus.current = false;
    headingRef.current.focus();
  });

  const home = member ? memberHome(member) : undefined;
  const notFound = call.stage.kind === 'notFound';
  if (gate || (room.error && !data) || notFound) {
    return (
      <>
        {region}
        <FocusPage back={BACK} home={home} offline={!online}>
          {gate ? (
            <section className={joinStyles.card}>{gate}</section>
          ) : (
            <SessionLoadError status={notFound ? 404 : room.error?.status} onRetry={room.retry} />
          )}
        </FocusPage>
      </>
    );
  }

  if (call.stage.kind === 'left' && data) {
    return (
      <>
        {region}
        <FocusPage back={BACK} home={home} offline={!online}>
          <CallLeft
            room={data}
            at={call.stage.at}
            timeZone={timeZone}
            done={done}
            onRejoin={restart}
            onDone={() => setDone(true)}
          />
        </FocusPage>
      </>
    );
  }

  const otherHere = !!data && !!other && presenceOf(other, data.booking.provider) === 'here';
  const minutesLeft = data
    ? Math.max(0, Math.ceil((Date.parse(data.booking.endsAt) - now.getTime()) / 60_000))
    : 0;
  const inCall = ['starting', 'permission', 'call'].includes(call.stage.kind);
  const hasAnswers = answers.data?.some((a) => a.answered) ?? false;
  const info = data && (
    <CallInfo
      people={[
        {
          person: data.me,
          name: `${data.me.name} (you)`,
          presence: call.joined ? P.here : P.notYet,
          tone: call.joined ? 'here' : 'away',
        },
        {
          person: data.booking.other,
          name: data.booking.other.name,
          presence: otherHere ? P.here : P.notYet,
          tone: otherHere ? 'here' : 'away',
        },
      ]}
      answersTitle={answersTitle(data)}
      answers={{
        answersSub: answersSub(data),
        answers: answers.data,
        answersLoading: answers.isLoading,
        answersFailed: !!answers.error,
        onRetryAnswers: answers.retry,
      }}
      guide={guideTips(data, hasAnswers)}
    />
  );
  const closePanel = () => {
    setPanelOpen(false);
    // The close went with the panel: focus back on the toggle.
    toggleRef.current?.focus();
  };

  return (
    <>
      {region}
      <FocusPage
        variant="call"
        back={BACK}
        home={home}
        offline={!online}
        onBack={
          inCall
            ? (e) => {
                e.preventDefault();
                setLeaving(true);
              }
            : undefined
        }
        bar={
          data ? (
            <>
              <SessionStatusPill tone="green" label={LIVE_NOW} live />
              <h1 className={styles.title}>{title}</h1>
              <span className={styles.time}>
                {CALL_COPY.header.ends(formatTime(data.booking.endsAt, timeZone), minutesLeft)}
              </span>
            </>
          ) : (
            <Skeleton width="280px" height="20px" />
          )
        }
        actions={
          data && !narrow ? (
            <Button
              ref={toggleRef}
              variant="secondary-outlined"
              size="small"
              aria-expanded={panelOpen}
              aria-controls={panelId}
              onClick={() => setPanelOpen((o) => !o)}
            >
              {panelOpen ? CALL_COPY.header.infoHide : CALL_COPY.header.infoShow}
            </Button>
          ) : undefined
        }
      >
        <div className={styles.view}>
          {narrow && (
            <div className={styles.phoneTop}>
              <div className={styles.phoneWho}>
                <span className={styles.phoneName}>{other?.name}</span>
                {data && (
                  <span className={styles.phoneSub}>
                    {`${otherHere ? P.here : P.notYet} · ${minutesLeft} min left`}
                  </span>
                )}
              </div>
              {data && call.stage.kind === 'call' && (
                <button
                  type="button"
                  className={styles.infoButton}
                  aria-label={P.title}
                  aria-haspopup="dialog"
                  onClick={() => setSheet(true)}
                >
                  <Icon name="description" size={18} />
                  {CALL_COPY.header.info}
                </button>
              )}
            </div>
          )}
          <section className={styles.stage} aria-label={CALL_COPY.frame}>
            {/* Daily's iframe goes here, and stays across every re-render. Out of
              any replay: its src carries the meeting token. */}
            <div
              ref={frameRef}
              className={styles.frame}
              data-no-replay=""
              aria-hidden={!!view || undefined}
              inert={!!view}
            />
            {view && (
              <CallMessage
                view={view}
                onRetry={restart}
                inlineActions={!narrow}
                headingRef={headingRef}
              />
            )}
          </section>
          {narrow && view && (
            <div className={styles.phoneActions}>
              <CallMessageActions view={view} onRetry={restart} />
            </div>
          )}
          {!narrow && panelOpen && info && (
            <aside id={panelId} className={styles.panel} aria-label={P.title}>
              <div className={styles.panelHead}>
                <h2 className={styles.panelTitle}>{P.title}</h2>
                <IconButton icon="close" aria-label={P.close} onClick={closePanel} />
              </div>
              <div className={styles.panelBody}>{info}</div>
            </aside>
          )}
        </div>
        {narrow && sheet && info && (
          <BottomSheet title={P.title} onClose={() => setSheet(false)}>
            {info}
          </BottomSheet>
        )}
        {leaving && (
          <ConfirmDialog
            title={CALL_COPY.leave.title}
            subtitle={CALL_COPY.leave.body}
            icon="call_end"
            keepLabel={CALL_COPY.leave.stay}
            confirmLabel={CALL_COPY.leave.confirm}
            onKeep={() => setLeaving(false)}
            onConfirm={() => {
              call.leave();
              router.push(BACK.href);
            }}
          />
        )}
      </FocusPage>
    </>
  );
}

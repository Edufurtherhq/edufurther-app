'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/atoms/Button/Button';
import { LiveRegion } from '@/components/atoms/LiveRegion/LiveRegion';
import { Icon } from '@/components/atoms/Icon/Icon';
import { IconButton } from '@/components/atoms/IconButton/IconButton';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { SessionStatusPill } from '@/components/molecules/SessionStatusPill/SessionStatusPill';
import { FocusPage } from '@/components/templates/FocusPage/FocusPage';
import { lockedPageGate, memberGate, SESSION_GATE } from '@/app/_shell/MentorGate';
import { useBookingAnswers } from '@/lib/api/data/sessionAnswers';
import { useSessionRoom } from '@/lib/api/data/sessionRoom';
import { useViewer } from '@/lib/api/data/viewer';
import { CALL_COPY, TROUBLE_COPY } from '@/lib/copy/session';
import { accessFor, memberHome } from '@/lib/utils/access';
import { viewerZone } from '@/lib/utils/format';
import { sessionPhase } from '@/lib/utils/sessionPhase';
import { useTabTitle } from '@/lib/utils/useTabTitle';
import { FIRST_PAINT_ZONE, useDeviceTimeZone } from '@/lib/utils/useDeviceTimeZone';
import { useIsNarrow } from '@/lib/utils/narrow';
import { useNow } from '@/lib/utils/useNow';
import { useOnline } from '@/lib/utils/useOnline';
import {
  answersSub,
  answersTitle,
  guideTips,
  isDrawnPhase,
  isOver,
  joiningClosedNote,
  lobbyTitle,
  showsLivePresence,
  standingLook,
  standingOf,
} from '../../_components/lobbyModel';
import { useEntryTrouble } from '../../_components/useEntryTrouble';
import { SessionLoadError } from '../../_components/SessionLoadError';
import joinStyles from '../../_components/SessionJoinScreen.module.css';
import { CallInfo } from './CallInfo';
import { CallLeft } from './CallLeft';
import { CallMessage, CallMessageActions } from './CallMessage';
import { callHeader, callMessage } from './callModel';
import { MoveCard } from './MoveCard';
import { useDailyCall } from './useDailyCall';
import styles from './CallScreen.module.css';

// None of these is on screen while the call starts, which already loads daily-js:
// each comes on idle or on first use (performance budget, 350kB first-load JS).
// CallLeft stays with the page: a failed load can reload it, which would start
// the call again just after they left.
const BottomSheet = lazyPart(
  () => import('@/components/templates/BottomSheet/BottomSheet').then((m) => m.BottomSheet),
  { close: (p) => p.onClose() },
);
const ConfirmDialog = lazyPart(
  () => import('@/components/templates/ConfirmDialog/ConfirmDialog').then((m) => m.ConfirmDialog),
  { close: (p) => p.onKeep() },
);

const BACK = { href: '/bookings', label: CALL_COPY.header.bookings };

const P = CALL_COPY.panel;

/** `/sessions/{id}/call`: an EduFurther video session's call, inside our page (ADR 0016). */
export function CallScreen({ id }: { id: string }) {
  const viewer = useViewer();
  const online = useOnline();
  const router = useRouter();
  // By width, not pointer: a narrow desktop window gets the phone's layout too.
  const narrow = useIsNarrow();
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
  // Moved to Google Meet (decision 392): the provider is Meet now, so the frame
  // goes (`ready` drops: destroyed, `left` reported with keepalive) and this
  // page says where the call went instead of sending them away.
  const moved = !!data?.booking.movedToMeetAt;
  const frameRef = useRef<HTMLDivElement>(null);
  // Moved closes the frame even while the backend still says `daily`.
  const ready = !gate && isDaily && !moved;
  const call = useDailyCall({ sessionId: id, ready, container: frameRef });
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
  // Moved, while the session is live: this page says where it went; once it's over, it goes too.
  const phase = data ? sessionPhase(data.booking, now) : null;
  const stay = moved && !!phase && isDrawnPhase(phase) && showsLivePresence(phase);
  const away = stay
    ? null
    : call.stage.kind === 'away'
      ? call.stage.to
      : data && (!isDaily || moved)
        ? `/sessions/${encodeURIComponent(id)}`
        : null;
  useEffect(() => {
    if (away) router.replace(away);
  }, [away, router]);

  const title = data ? lobbyTitle(data) : null;
  // The pill and the line say the session's phase, as the session page does (QA D2, D3).
  const header = data && phase ? callHeader(data.booking, phase, now, timeZone) : null;
  useTabTitle(title && `Call · ${title} · EduFurther`, moved ? TROUBLE_COPY.moved.tabPrefix : '');

  const tr = useEntryTrouble({
    id,
    room: data,
    phase: phase && isDrawnPhase(phase) ? phase : null,
    joined: call.joined,
  });
  // Someone's call isn't opening: the backend takes a move (`entry_trouble`).
  const canMove =
    !!data && !moved && (data.me.entryTrouble === true || data.booking.other.entryTrouble === true);
  const other = data?.booking.other;
  const view = callMessage(call.stage, {
    sessionId: id,
    otherFirst: other?.firstName ?? '',
    closedNote: data ? joiningClosedNote(data.booking, timeZone) : null,
    canMove,
    moved: moved && other ? TROUBLE_COPY.moved.why(tr.movedWho, other.firstName) : null,
  });
  // Join on Google Meet, once moved (to Safari from the installed iPhone app, ADR 0013).
  const meet = { move: tr.move, join: tr.enter };
  // The card over the call: the other person can't get in, while this one is
  // in it. Closed, it stays away until that changes.
  const [cardClosed, setCardClosed] = useState(false);
  const stageRef = useRef<HTMLElement>(null);
  const otherStuck = tr.trouble === 'other';
  if (!otherStuck && cardClosed) setCardClosed(false);
  const showCard = otherStuck && !cardClosed && call.stage.kind === 'call' && !view && !!other;
  const cardText = other
    ? `${TROUBLE_COPY.card.title(other.firstName)}. ${TROUBLE_COPY.card.body(other.firstName)}`
    : '';
  // Starting and permission are said through a LiveRegion; failures stay
  // alerts on the message. Every branch below returns [region, page], so the
  // region stays mounted when the view swaps (Rejoin from the left screen) and
  // each new line is heard. On first load the same words are the page's heading.
  const spoken = view && !view.role ? [view.title, view.body].filter(Boolean).join('. ') : null;
  // The card is said here once, as it appears; it has no live role of its own.
  const region = (
    <LiveRegion
      message={spoken ? { text: spoken, id: 1 } : showCard ? { text: cardText, id: 2 } : null}
    />
  );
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

  if (call.stage.kind === 'left' && data && !moved) {
    return (
      <>
        {region}
        <FocusPage back={BACK} home={home} offline={!online}>
          <CallLeft
            room={data}
            status={header?.status ?? null}
            over={!!phase && isOver(phase)}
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

  // The other person's row and the phone's line, in the call's words.
  const otherStanding = standingLook(data && other ? standingOf(other, data) : 'away', P.notYet);
  const myStanding = standingLook(call.joined ? 'here' : 'away', P.notYet, true);
  const inCall = !moved && ['starting', 'permission', 'call'].includes(call.stage.kind);
  const hasAnswers = answers.data?.some((a) => a.answered) ?? false;
  const info = data && (
    <CallInfo
      people={[
        {
          person: data.me,
          name: `${data.me.name} (you)`,
          presence: myStanding.words,
          tone: myStanding.tone,
        },
        {
          person: data.booking.other,
          name: data.booking.other.name,
          presence: otherStanding.words,
          tone: otherStanding.tone,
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
          header ? (
            <>
              {header.status && <SessionStatusPill {...header.status} />}
              <h1 className={styles.title}>{title}</h1>
              {header.line && <span className={styles.time}>{header.line}</span>}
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
                {header && (
                  <span className={styles.phoneSub}>
                    {[otherStanding.words, header.phone].filter(Boolean).join(' · ')}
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
          <section
            ref={stageRef}
            tabIndex={-1}
            className={styles.stage}
            aria-label={CALL_COPY.frame}
          >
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
                meet={meet}
                inlineActions={!narrow}
                headingRef={headingRef}
              />
            )}
            {showCard && (
              <MoveCard
                otherFirst={other.firstName}
                move={tr.move}
                onClose={() => {
                  setCardClosed(true);
                  // Dismiss went with the card: focus to the call area.
                  stageRef.current?.focus();
                }}
              />
            )}
          </section>
          {narrow && view && (
            <div className={styles.phoneActions}>
              <CallMessageActions view={view} onRetry={restart} meet={meet} />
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
        {tr.dialog}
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

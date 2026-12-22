import { useEffect, useRef } from 'react';
import { Button, ButtonLink } from '@/components/atoms/Button/Button';
import { SessionLobby } from '@/components/organisms/SessionLobby/SessionLobby';
import { CALL_COPY } from '@/lib/copy/session';
import { LIVE_NOW } from '@/lib/copy/sessionLive';
import { formatTime } from '@/lib/utils/format';
import type { SessionRoom } from '@/types/booking';
import { standingLook, standingOf } from '../../_components/lobbyModel';
import joinStyles from '../../_components/SessionJoinScreen.module.css';

type CallLeftProps = {
  room: SessionRoom;
  /** When they left. */
  at: string;
  timeZone: string;
  /** "I'm done" pressed: the ended variant. */
  done: boolean;
  onRejoin: () => void;
  onDone: () => void;
};

const L = CALL_COPY.left;

/**
 * After the call (Session Join.dc.html `call=left`): the session's lobby
 * saying they left, with Rejoin call and I'm done; once done, that the
 * session has ended for them and the way to Bookings. Focus moves to its
 * title: the frame that had it is gone.
 */
export function CallLeft({ room, at, timeZone, done, onRejoin, onDone }: CallLeftProps) {
  const other = room.booking.other;
  const standing = standingLook(standingOf(other, room), CALL_COPY.panel.notYet);
  const otherHere = standing.tone === 'here';
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('h1')?.focus();
  }, [done]);
  return (
    <section ref={ref} className={joinStyles.card}>
      <SessionLobby
        ground={done ? 'white' : 'green'}
        status={
          done
            ? { tone: 'neutral', label: L.ended }
            : { tone: 'green', label: LIVE_NOW, live: true }
        }
        title={done ? L.endedTitle : L.title}
        meta={done ? L.endedBody : otherHere ? L.body(other.firstName) : L.bodyAlone}
        clock={null}
        people={[
          {
            person: room.me,
            name: 'You',
            presence: L.leftAt(formatTime(at, timeZone)),
            tone: 'away',
          },
          {
            person: other,
            name: other.firstName,
            presence: standing.words,
            tone: standing.tone,
          },
        ]}
        actions={
          done ? (
            <ButtonLink href="/bookings" prefetch={false} size="large" fullWidth>
              {L.bookings}
            </ButtonLink>
          ) : (
            <>
              <Button size="large" fullWidth onClick={onRejoin}>
                {L.rejoin}
              </Button>
              <Button size="large" variant="secondary-outlined" fullWidth onClick={onDone}>
                {L.done}
              </Button>
            </>
          )
        }
      />
    </section>
  );
}

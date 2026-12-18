'use client';

import Link from 'next/link';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Tag } from '@/components/atoms/Tag/Tag';
import { CopyLinkButton } from '@/components/molecules/CopyLinkButton/CopyLinkButton';
import { SideDrawer } from '@/components/templates/SideDrawer/SideDrawer';
import type {
  AdminSessionDetail,
  AdminSessionPerson,
  AdminSessionRow,
  AttendanceStatus,
} from '@/lib/api/data/adminSessions';
import { ATTENDANCE_WORDS, SESSION_DRAWER as D } from '@/lib/copy/adminSessions';
import { cx } from '@/lib/utils/cx';
import { dayLabel, formatTime, formatDuration } from '@/lib/utils/format';
import { offsetOf } from '@/lib/utils/timezones';
import { DrawerError, DrawerLoading } from '../../_components/DrawerStates';
import { laneRows } from './laneRows';
import { sessionTitle, statusTag, zoneAt } from './sessionLines';
import { SessionLanes } from './SessionLanes';
import styles from './SessionDrawer.module.css';

type Props = {
  /** The row it was opened from: the header shows while the detail loads. */
  row: AdminSessionRow;
  detail: AdminSessionDetail | undefined;
  detailStatus: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  /** The admin's zone. */
  zone: string;
  onClose: () => void;
};

const ATTENDANCE_TONE: Record<AttendanceStatus, string | undefined> = {
  attended: styles.success,
  noShow: styles.danger,
  leftEarly: styles.warning,
  pending: undefined,
};

/** Each person's admin page: a mentor opens in Mentors' drawer; mentees have only Credits. */
const personHref = (role: 'Mentee' | 'Mentor', p: AdminSessionPerson) =>
  role === 'Mentor' ? `/admin/mentors?mentor=${encodeURIComponent(p.id)}` : '/admin/credits';

function PersonCard({ role, p }: { role: 'Mentee' | 'Mentor'; p: AdminSessionPerson }) {
  const a = p.attendance;
  return (
    <div className={cx(styles.person, role === 'Mentor' && styles.mentorSide)}>
      <Avatar size="md" initials={p.initials} tone={p.cover} src={p.photoUrl} alt="" />
      <div className={styles.personText}>
        <Link href={personHref(role, p)} prefetch={false} className={styles.link}>
          {p.name}
        </Link>
        <span className={cx(styles.role, ATTENDANCE_TONE[a])}>
          {D.role(role, ATTENDANCE_WORDS[a])}
        </span>
      </div>
    </div>
  );
}

/** "Tue, Dec 15, 4:00 to 4:45 pm WAT · topic · Together 13 min". */
function whenLine(r: AdminSessionRow, d: AdminSessionDetail | undefined, zone: string) {
  const end = formatTime(r.endsAt, zone);
  let start = formatTime(r.startsAt, zone);
  // "4:00 to 4:45 pm": one am/pm when both ends share it.
  if (start.slice(-2) === end.slice(-2)) start = start.slice(0, -3);
  return [
    D.when(dayLabel(r.startsAt, zone), start, end, zoneAt(zone, r.startsAt)),
    d?.topic,
    d?.measuredMinutes != null ? D.together(formatDuration(d.measuredMinutes * 60)) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * One session's drawer (Option B): the type, status and ID up top, then who
 * took part and what each of them did, in two lanes. 560px from the right,
 * full screen on phones.
 */
export function SessionDrawer({ row, detail, detailStatus, onRetry, zone, onClose }: Props) {
  const title = sessionTitle(row);
  const tag = statusTag(row.status);
  const mentorZone = row.mentorZone;
  const at = new Date(row.startsAt);
  const otherClock = !!mentorZone && offsetOf(mentorZone, at) !== offsetOf(zone, at);
  return (
    <SideDrawer
      noReplay
      open
      title={title.text}
      width="lg"
      onClose={onClose}
      header={
        <div className={styles.header}>
          <h2 className={cx(styles.name, title.removed && styles.removed)}>{title.text}</h2>
          <div className={styles.headMeta}>
            <Tag tone={tag.tone}>{tag.text}</Tag>
            <span className={styles.idRow}>
              <span className="sr-only">{D.idLabel}</span>
              <span className={styles.id}>{row.id}</span>
              <CopyLinkButton
                label={D.copyId}
                url={row.id}
                icon="content_copy"
                title={D.copyId}
                copiedText={D.copied}
              />
            </span>
          </div>
          <p className={styles.when}>{whenLine(row, detail, zone)}</p>
          {otherClock && mentorZone && (
            <p className={styles.when}>
              {D.mentorTime(formatTime(row.startsAt, mentorZone), zoneAt(mentorZone, row.startsAt))}
            </p>
          )}
        </div>
      }
    >
      <section className={styles.people} aria-label={D.people}>
        <PersonCard role="Mentee" p={row.mentee} />
        <PersonCard role="Mentor" p={row.mentor} />
      </section>
      {detailStatus === 'loading' && (
        <DrawerLoading label={D.loading} heights={['56px', '56px', '56px', '40px']} />
      )}
      {detailStatus === 'error' && (
        <DrawerError
          title={D.loadFailed}
          body={D.loadFailedBody}
          retryLabel={D.retry}
          onRetry={onRetry}
        />
      )}
      {detailStatus === 'ready' && detail && (
        <section className={styles.timeline}>
          <h3 className={styles.sectionHead}>{D.timeline}</h3>
          <SessionLanes rows={laneRows(detail, zone)} label={D.timeline} />
        </section>
      )}
    </SideDrawer>
  );
}

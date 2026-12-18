'use client';

import Link from 'next/link';
import { useId } from 'react';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Tag } from '@/components/atoms/Tag/Tag';
import { AnswerItem } from '@/components/molecules/AnswerItem/AnswerItem';
import { CollapsibleSection } from '@/components/molecules/CollapsibleSection/CollapsibleSection';
import { CopyLinkButton } from '@/components/molecules/CopyLinkButton/CopyLinkButton';
import { LoadError, StateCard } from '@/components/molecules/StateCard/StateCard';
import { SideDrawer } from '@/components/templates/SideDrawer/SideDrawer';
import type {
  AdminSessionDetail,
  AdminSessionPerson,
  AdminSessionRow,
  AttendanceStatus,
} from '@/lib/api/data/adminSessions';
import { ATTENDANCE_WORDS, SESSION_DRAWER as D } from '@/lib/copy/adminSessions';
import { cx } from '@/lib/utils/cx';
import { dayLabel, formatDuration, formatTime, timeSpan } from '@/lib/utils/format';
import { dayKey } from '@/lib/utils/slots';
import { offsetOf } from '@/lib/utils/timezones';
import { adminTable as t } from '../../_components/AdminTable';
import { DrawerHeader } from '../../_components/DrawerHeader';
import { DrawerLoading } from '../../_components/DrawerLoading';
import { laneRows } from './laneRows';
import { sessionTitle, statusTag, zoneAt } from './sessionLines';
import { SessionLanes } from './SessionLanes';
import styles from './SessionDrawer.module.css';

type Props = {
  /** The row it was opened from: the header shows while the detail loads. */
  row: AdminSessionRow;
  detail: AdminSessionDetail | undefined;
  /** `missing`: the server has no such session (404), so there is nothing to retry. */
  detailStatus: 'loading' | 'error' | 'missing' | 'ready';
  onRetry: () => void;
  /** The admin's zone. */
  zone: string;
  /** The clock a lapsed request is read against. */
  now: Date;
  onClose: () => void;
};

const ATTENDANCE_TONE: Record<AttendanceStatus, string | undefined> = {
  // The admin table's tone classes; untoned is the role line's own grey.
  attended: t.success,
  noShow: t.danger,
  leftEarly: t.warning,
  pending: styles.roleMuted,
};

/**
 * A mentor's name opens them in Mentors (its `?mentor=` link). Mentees have
 * no admin page of their own to land on, so theirs is plain text, as is a
 * deleted account's.
 */
function PersonCard({ role, p }: { role: 'Mentee' | 'Mentor'; p: AdminSessionPerson }) {
  return (
    <div className={cx(styles.person, role === 'Mentor' && styles.mentorSide)}>
      <Avatar
        size="md"
        initials={p.initials}
        tone={p.cover}
        src={p.avatarUrl}
        focus={p.avatarFocus}
        alt=""
      />
      <div className={styles.personText}>
        {role === 'Mentor' && !p.deleted ? (
          <Link
            href={`/admin/mentors?mentor=${encodeURIComponent(p.id)}`}
            prefetch={false}
            className={styles.link}
          >
            {p.name}
          </Link>
        ) : (
          <span className={styles.plainName}>{p.name}</span>
        )}
        <span className={cx(styles.role, ATTENDANCE_TONE[p.attendance])}>
          {D.role(role, ATTENDANCE_WORDS[p.attendance])}
        </span>
      </div>
    </div>
  );
}

/** "Tue, Dec 15, 4:00 to 4:45 pm WAT · topic · Together 13 min". */
function whenLine(r: AdminSessionRow, d: AdminSessionDetail | undefined, zone: string) {
  return [
    D.when(
      dayLabel(r.startsAt, zone),
      timeSpan(r.startsAt, r.endsAt, zone),
      zoneAt(zone, r.startsAt),
    ),
    d?.topic,
    d?.measuredMinutes != null ? D.together(formatDuration(d.measuredMinutes * 60)) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The mentor's own clock, when it isn't the admin's; their day too when that differs. */
function mentorTimeLine(r: AdminSessionRow, zone: string): string | null {
  const theirs = r.mentor.timeZone;
  const at = new Date(r.startsAt);
  if (!theirs || offsetOf(theirs, at) === offsetOf(zone, at)) return null;
  const otherDay = dayKey(r.startsAt, theirs) !== dayKey(r.startsAt, zone);
  return D.mentorTime(
    formatTime(r.startsAt, theirs),
    zoneAt(theirs, r.startsAt),
    otherDay ? dayLabel(r.startsAt, theirs) : undefined,
  );
}

/**
 * One session's drawer (Option B): the type, status and ID up top, then who
 * took part and what each of them did, in two lanes. 560px from the right,
 * full screen on phones.
 */
export function SessionDrawer({
  row: listRow,
  detail,
  detailStatus,
  onRetry,
  zone,
  now,
  onClose,
}: Props) {
  // The detail is the fresher read: once it lands, the header follows it, so a
  // row cached before a move or a settle never sits over a timeline that disagrees.
  const row: AdminSessionRow = detailStatus === 'ready' && detail ? detail : listRow;
  const title = sessionTitle(row);
  const tag = statusTag(row, now);
  const theirTime = mentorTimeLine(row, zone);
  const timelineId = useId();
  return (
    <SideDrawer
      noReplay
      open
      title={title.text}
      width="lg"
      onClose={onClose}
      header={
        <DrawerHeader
          title={title.text}
          muted={title.removed}
          meta={
            <>
              <Tag tone={tag.tone}>{tag.text}</Tag>
              <span className={styles.idRow}>
                <span className="sr-only">{D.idLabel}</span>
                <span className={styles.id}>{row.id}</span>
                <CopyLinkButton
                  label={D.copyId}
                  text={row.id}
                  icon="content_copy"
                  title={D.copyId}
                  copiedText={D.copied}
                />
              </span>
            </>
          }
        >
          <p className={styles.when}>{whenLine(row, detail, zone)}</p>
          {theirTime && <p className={styles.when}>{theirTime}</p>}
        </DrawerHeader>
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
        <LoadError
          compact
          title={D.loadFailed}
          body={D.loadFailedBody}
          retryLabel={D.retry}
          onRetry={onRetry}
        />
      )}
      {detailStatus === 'missing' && (
        <StateCard compact illustration="search-results" title={D.missing} body={D.missingBody} />
      )}
      {detailStatus === 'ready' && detail && (
        <section className={styles.timeline}>
          <h3 id={timelineId} className={styles.sectionHead}>
            {D.timeline}
          </h3>
          <SessionLanes rows={laneRows(detail, zone)} labelledBy={timelineId} />
        </section>
      )}
      {detailStatus === 'ready' && !!detail?.answers.length && (
        // The members' own answer, closed: the timeline is what the admin came for.
        // No file viewer here, so a file reads as its name.
        <CollapsibleSection title={D.answers} headingLevel={3}>
          {detail.answers.map((a) => (
            <AnswerItem key={a.questionId} answer={a} />
          ))}
        </CollapsibleSection>
      )}
    </SideDrawer>
  );
}

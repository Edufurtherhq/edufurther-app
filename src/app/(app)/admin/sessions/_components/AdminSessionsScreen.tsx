'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { EmptyState } from '@/components/molecules/EmptyState/EmptyState';
import { LoadMore } from '@/components/molecules/LoadMore/LoadMore';
import { PageHeader } from '@/components/molecules/PageHeader/PageHeader';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { useTimedToast } from '@/components/molecules/Snackbar/useTimedToast';
import { LoadError } from '@/components/molecules/StateCard/StateCard';
import {
  isSessionMissing,
  SESSIONS_PAGE_SIZE as PAGE,
  useAdminSession,
  useAdminSessions,
  useAdminSessionsSummary,
} from '@/lib/api/data/adminSessions';
import { viewStatus } from '@/lib/api/data/queryStatus';
import { useViewer } from '@/lib/api/data/viewer';
import {
  SESSION_FILTERS,
  SESSION_STATES,
  SESSION_TABLE,
  SESSION_TILES,
  SESSIONS_PAGE,
} from '@/lib/copy/adminSessions';
import { showMoreLabel } from '@/lib/copy/loadMore';
import { viewerZone } from '@/lib/utils/format';
import { pushQuery, replaceQuery } from '@/lib/utils/replaceQuery';
import { isUuid } from '@/lib/utils/text';
import { useDebouncedValue } from '@/lib/utils/useDebouncedValue';
import { FIRST_PAINT_ZONE, useDeviceTimeZone } from '@/lib/utils/useDeviceTimeZone';
import { useMinuteClock } from '@/lib/utils/useMinuteClock';
import { AdminTableSkeleton, adminTable } from '../../_components/AdminTable';
import { SessionDrawer } from './SessionDrawer';
import { SessionFilterBar } from './SessionFilterBar';
import {
  filtersActive,
  NO_SESSION_FILTERS,
  sessionSearch,
  withStatus,
  type SessionFilters,
} from './sessionFilters';
import { SessionStatusTiles, type TileNote } from './SessionStatusTiles';
import { SessionTable } from './SessionTable';
import styles from './AdminSessionsScreen.module.css';

const SEARCH_MS = 250;
type Toast = { text: string; stamp: number };

/**
 * /admin/sessions, the session tracker (Option B: tiles, table, two-lane
 * drawer). The only place on the page that calls the hooks. The tiles pick a
 * status; search, date and sort go to the server, which pages 25 at a time.
 * `?session=<id>` opens that session's drawer; closing removes it.
 */
export function AdminSessionsScreen() {
  const viewer = useViewer();
  const member = viewer.kind === 'member' ? viewer : null;
  const adminId = member?.isAdmin ? member.id : null;
  const zone = viewerZone(member?.timeZone, useDeviceTimeZone() ?? FIRST_PAINT_ZONE);
  const now = useMinuteClock();

  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<SessionFilters>(NO_SESSION_FILTERS);
  const [toast, setToast] = useTimedToast<Toast>(4000);
  const term = useDebouncedValue(q.trim(), SEARCH_MS);
  const search = sessionSearch(term, filters.date, zone, now);

  const summary = useAdminSessionsSummary(adminId, search);
  const list = useAdminSessions(adminId, { ...search, status: filters.status, sort: filters.sort });

  // The address says which session is open; only a session id is one.
  const params = useSearchParams();
  const pathname = usePathname() ?? '/admin/sessions';
  const linked = params?.get('session') ?? null;
  const openId = linked && isUuid(linked) ? linked : null;
  const detail = useAdminSession(adminId, openId);
  // Opened from a row, the entry is ours: closing steps Back to the list.
  const pushed = useRef(false);
  useEffect(() => {
    if (!linked) pushed.current = false;
  }, [linked]);

  const rows = list.rows ?? [];
  const row = (openId && rows.find((r) => r.id === openId)) || detail.data || null;

  const say = (text: string) => setToast((t) => ({ text, stamp: (t?.stamp ?? 0) + 1 }));
  // A link to no session (not an id, a 404) or one that failed, with no row
  // to open the drawer on: say so over the list and drop the param.
  const badLink = !!linked && !openId;
  const lostLink = !!openId && !row && detail.isError;
  useEffect(() => {
    if (!badLink && !lostLink) return;
    say(
      badLink || isSessionMissing(detail.error)
        ? SESSION_STATES.linkMissing
        : SESSION_STATES.linkFailed,
    );
    replaceQuery(pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per bad link
  }, [badLink, lostLink]);

  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const regionRef = useRef<HTMLDivElement>(null);
  const rowRef = useCallback(
    (id: string) => (el: HTMLButtonElement | null) => {
      if (el) rowRefs.current.set(id, el);
      else rowRefs.current.delete(id);
    },
    [],
  );

  const open = (id: string) => {
    pushed.current = true;
    pushQuery(`${pathname}?session=${encodeURIComponent(id)}`);
  };
  const close = () => {
    const id = openId;
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else replaceQuery(pathname);
    // Back to the row it came from, or the table when it isn't on screen.
    requestAnimationFrame(() => {
      const el = id ? rowRefs.current.get(id) : null;
      (el?.isConnected ? el : regionRef.current)?.focus();
    });
  };

  const counts = summary.data?.counts ?? null;
  const notes: Partial<Record<'pending' | 'confirmed', TileNote>> = {};
  if (summary.data?.respondSoon)
    notes.pending = { text: SESSION_TILES.expireSoon(summary.data.respondSoon), tone: 'warning' };
  if (summary.data?.startingSoon)
    notes.confirmed = { text: SESSION_TILES.startingSoon(summary.data.startingSoon) };

  const status = viewStatus(list.query);
  const active = filtersActive(q, filters);
  // The list's whole size: the picked tile's count, else every status.
  const total = summary.data
    ? filters.status
      ? summary.data.counts[filters.status]
      : summary.data.total
    : null;
  const empty =
    rows.length > 0
      ? null
      : isUuid(term)
        ? SESSION_STATES.noId
        : active
          ? SESSION_STATES.noMatch
          : SESSION_STATES.empty;
  const more = list.more;

  return (
    <div className={styles.screen}>
      <PageHeader title={SESSIONS_PAGE.title} subtitle={SESSIONS_PAGE.subtitle} />
      <SessionStatusTiles
        counts={counts}
        loading={summary.isPending}
        notes={notes}
        selected={filters.status}
        onSelect={(s) => setFilters((f) => withStatus(f, s))}
      />
      <SessionFilterBar
        q={q}
        onQuery={setQ}
        filters={filters}
        onChange={setFilters}
        count={
          status === 'ready' && total !== null ? SESSION_FILTERS.count(rows.length, total) : null
        }
        active={active}
        onClear={() => {
          setQ('');
          setFilters(NO_SESSION_FILTERS);
        }}
      />
      <div ref={regionRef} tabIndex={-1} className={styles.region}>
        {status === 'loading' && <AdminTableSkeleton label={SESSION_TABLE.loading} />}
        {status === 'error' && (
          <LoadError
            framed
            headingLevel={2}
            title={SESSION_STATES.error.title}
            body={SESSION_STATES.error.body}
            retryLabel={SESSION_STATES.error.retry}
            onRetry={() => void list.query.refetch()}
            retrying={list.query.isFetching}
          />
        )}
        {status === 'ready' &&
          (empty ? (
            <div className={adminTable.state}>
              <EmptyState
                illustration={empty === SESSION_STATES.empty ? 'calendar' : 'search-results'}
                size={120}
                headingLevel={2}
                title={empty.title}
                description={empty.body}
              />
            </div>
          ) : (
            <>
              <SessionTable
                rows={rows}
                statusFilter={filters.status}
                zone={zone}
                now={now}
                openId={openId}
                onOpen={open}
                rowRef={rowRef}
              />
              {(more.hasMore || more.loadMoreFailed) && (
                <LoadMore
                  label={showMoreLabel(PAGE, total === null ? null : total - rows.length)}
                  onLoadMore={more.loadMore}
                  busy={more.loadingMore}
                  error={more.loadMoreFailed ? SESSION_STATES.moreFailed : null}
                />
              )}
            </>
          ))}
      </div>
      {openId && row && (
        <SessionDrawer
          row={row}
          detail={detail.data}
          detailStatus={
            detail.isError && isSessionMissing(detail.error) ? 'missing' : viewStatus(detail)
          }
          onRetry={() => void detail.refetch()}
          zone={zone}
          now={now}
          onClose={close}
        />
      )}
      <Snackbar message={toast?.text ?? null} stamp={toast?.stamp} tone="error" />
    </div>
  );
}

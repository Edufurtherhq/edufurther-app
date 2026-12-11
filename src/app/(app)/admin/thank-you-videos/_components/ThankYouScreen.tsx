'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Tabs } from '@/components/atoms/Tabs/Tabs';
import { EmptyState } from '@/components/molecules/EmptyState/EmptyState';
import { LoadMore } from '@/components/molecules/LoadMore/LoadMore';
import { PageHeader } from '@/components/molecules/PageHeader/PageHeader';
import { Snackbar } from '@/components/molecules/Snackbar/Snackbar';
import { useTimedToast } from '@/components/molecules/Snackbar/useTimedToast';
import { ConfirmDialog } from '@/components/templates/ConfirmDialog/ConfirmDialog';
import {
  isHostFailed,
  isNotReviewable,
  isVideoGone,
  remindFailure,
  RemindStopped,
  useThankYouAction,
  useThankYouPlayback,
  useThankYouRemind,
  REMIND_BATCH,
  REMIND_CATCH_UP_MS,
  useThankYouVideo,
  useThankYouVideos,
  type ThankYouTab,
  type ThankYouVideo,
} from '@/lib/api/data/adminThankYou';
import { isGrantUnsure, isNobodyGranted, useAddCredits } from '@/lib/api/data/adminCredits';
import { viewStatus } from '@/lib/api/data/queryStatus';
import { ADMIN_GRANT_RECIPIENTS_MAX } from '@/lib/config/adminCredits';
import { THANK_YOU_GIFT_CREDITS } from '@/lib/config/adminThankYou';
import { resetsOnFor } from '@/lib/utils/credits';
import { pushQuery, replaceQuery } from '@/lib/utils/replaceQuery';
import { isUuid, safeDecode } from '@/lib/utils/text';
import { useViewer } from '@/lib/api/data/viewer';
import { ADMIN_ACTION_FAILED, ADMIN_PAGES } from '@/lib/copy/admin';
import {
  giftOutcome,
  remindOutcome,
  THANK_YOU_DELETE as D,
  THANK_YOU_EMPTY,
  THANK_YOU_GIFT as G,
  THANK_YOU_GIFT_NOTE,
  THANK_YOU_REMIND,
  THANK_YOU_REVIEW as R,
  THANK_YOU_STATUS,
  THANK_YOU_TABLE as T,
  THANK_YOU_TABS,
  THANK_YOU_TABS_LABEL,
  THANK_YOU_TOAST,
} from '@/lib/copy/adminThankYou';
import { AdminBulkBar } from '../../_components/AdminBulkBar';
import { LoadError } from '@/components/molecules/StateCard/StateCard';
import { AdminTableSkeleton, adminTable } from '../../_components/AdminTable';
import { toggleAllIds, toggleId } from '../../_components/RowChecks';
import { PickedConfirm } from './PickedConfirm';
import { RemindDialog } from './RemindDialog';
import { ReviewDialog, type ReviewAction } from './ReviewDialog';
import { nameOf, videoLine, VideoTable } from './VideoTable';
import styles from './ThankYouScreen.module.css';

const BASE = '/admin/thank-you-videos';
const inReview = (pathname: string | null) => !!pathname?.startsWith(`${BASE}/`);
/**
 * /admin/thank-you-videos/{id}: the review open (a link from the team's emails,
 * or a row). Only an invite id (a UUID) is one; anything else is not found and
 * never fetched.
 */
export function videoIdFrom(pathname: string | null): string | null {
  if (!inReview(pathname)) return null;
  const id = safeDecode(pathname!.slice(BASE.length + 1));
  return id && isUuid(id) ? id : null;
}

const panelOf = (t: ThankYouTab) => `thank-you-${t}`;
const TOAST: Record<ReviewAction, string> = {
  approve: THANK_YOU_TOAST.approved,
  reject: THANK_YOU_TOAST.rejected,
  withdraw: THANK_YOU_TOAST.deleted,
};

type Toast = { text: string; stamp: number; tone?: 'success' | 'error' };

/**
 * /admin/thank-you-videos (decision 372; Admin Thank-you videos.dc.html).
 * The only place on the page that calls the hooks. A video row opens the
 * review; a waiting row opens nothing, and its action is "Send reminder"
 * (one row, or the Waiting tab's checks through the bulk bar). An approved
 * row's action is "Give 3 credits" to its mentee, the same two ways.
 */
export function ThankYouScreen() {
  const viewer = useViewer();
  const member = viewer.kind === 'member' ? viewer : null;
  const adminId = member?.isAdmin ? member.id : null;
  const zone = member?.timeZone;

  const [tab, setTabState] = useState<ThankYouTab>('review');
  // The address says which review is open; the row clicked saves a fetch.
  const pathname = usePathname();
  const pathId = videoIdFrom(pathname);
  const [picked, setPicked] = useState<ThankYouVideo | null>(null);
  // Opened from a row, the entry is ours: closing steps Back to the list.
  const pushed = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Reviewed by someone else meanwhile (409): the dialog keeps its message, no buttons.
  const [settled, setSettled] = useState(false);
  const [toast, setToast] = useTimedToast<Toast>();
  // The Waiting tab's checks, and the invites the reminder confirm is for: the
  // rows as they were when it opened, so the refetch after a send can't redraw it.
  const [checked, setChecked] = useState<string[]>([]);
  const [reminding, setReminding] = useState<{ rows: ThankYouVideo[]; bulk: boolean } | null>(null);
  const [remindError, setRemindError] = useState<{ text: string; locked: boolean } | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  // A credit gift's confirm: every row picked (their checks clear after), and
  // the rows it is for, one per mentee, as they were when it opened.
  const [giving, setGiving] = useState<{
    picked: ThankYouVideo[];
    rows: ThankYouVideo[];
    bulk: boolean;
  } | null>(null);
  const [giftError, setGiftError] = useState<{ text: string; locked: boolean } | null>(null);
  // Mentees whose gift's outcome is unknown: no Give for them until the list
  // has checked again, so a changed pick can't grant twice under a new key.
  const [held, setHeld] = useState<string[]>([]);
  const regionRef = useRef<HTMLDivElement>(null);

  // Closed (a button, a decision or Back): no row kept, so Forward shows the
  // video as it is now, not as it was when it was opened.
  const [seenPath, setSeenPath] = useState(pathId);
  if (seenPath !== pathId) {
    setSeenPath(pathId);
    if (!pathId) {
      setPicked(null);
      setSettled(false);
    }
  }

  const list = useThankYouVideos(adminId, tab);
  // The list's copy is the freshest; the row that opened it covers the moment
  // an action moves it out of this tab.
  const known = pathId
    ? (list.rows?.find((r) => r.id === pathId) ?? (picked?.id === pathId ? picked : null))
    : null;
  // A deep link to a row this tab hasn't got: fetch that one.
  const single = useThankYouVideo(adminId, pathId && !known ? pathId : null);
  const open = pathId ? (known ?? single.data ?? null) : null;
  // Keep the row that opened it: an action can move it out of this tab mid-review.
  if (open && picked !== open) setPicked(open);
  // The review's clip; not while the delete confirm stands in for it.
  const playback = useThankYouPlayback(adminId, open?.hasClip && !deleting ? open.id : null);
  const act = useThankYouAction(adminId);
  // Progress shows only once a list needs more than one batch.
  const sender = useThankYouRemind(adminId, (done, total) =>
    setProgress(total > REMIND_BATCH ? THANK_YOU_REMIND.progress(done, total) : null),
  );
  const giver = useAddCredits();
  const pending = act.isPending ? (act.variables?.action ?? null) : null;

  const toList = () => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else replaceQuery(BASE);
  };
  const close = () => {
    toList();
    setDeleting(false);
    setError(null);
    setDeleteError(null);
  };
  const setTab = (next: string) => {
    setTabState(next as ThankYouTab);
    setChecked([]);
    close();
  };
  const openReview = (v: ThankYouVideo) => {
    setPicked(v);
    pushed.current = true;
    pushQuery(`${BASE}/${encodeURIComponent(v.id)}`);
    setError(null);
    setSettled(false);
  };

  // A minute after an unsure gift, the list is read again and Give comes back.
  const refetchList = list.query.refetch;
  useEffect(() => {
    if (held.length === 0) return;
    const timer = setTimeout(
      () => void refetchList().finally(() => setHeld([])),
      REMIND_CATCH_UP_MS,
    );
    return () => clearTimeout(timer);
  }, [held, refetchList]);

  // Back (the browser's) closed it: the next close has no entry of ours to pop.
  useEffect(() => {
    if (!pathId) pushed.current = false;
  }, [pathId]);

  // A link to a video that isn't there (not an id, or a 404), or that didn't
  // load: say so over the list.
  const notAnId = inReview(pathname) && !pathId;
  const linkFailed = notAnId || (pathId !== null && !known && single.isError);
  useEffect(() => {
    if (!linkFailed) return;
    const text = notAnId || isVideoGone(single.error) ? T.gone : T.openFailed;
    setToast((t) => ({ text, stamp: (t?.stamp ?? 0) + 1, tone: 'error' }));
    replaceQuery(BASE);
  }, [linkFailed, notAnId, single.error, setToast]);

  const run = (action: ReviewAction, reason?: string) => {
    if (!open || act.isPending) return;
    setError(null);
    setDeleteError(null);
    act.mutate(
      { id: open.id, action, reason },
      {
        onSuccess: () => {
          close();
          setPicked(null);
          setSettled(false);
          setToast((t) => ({ text: TOAST[action], stamp: (t?.stamp ?? 0) + 1, tone: 'success' }));
          // The row may have left this tab: focus lands on the list, not the page.
          requestAnimationFrame(() => regionRef.current?.focus());
        },
        onError: (e) => {
          if (action === 'withdraw')
            setDeleteError(isHostFailed(e) ? R.hostFailed : ADMIN_ACTION_FAILED);
          else if (isNotReviewable(e)) {
            setError(R.notReviewable);
            setSettled(true);
          } else setError(ADMIN_ACTION_FAILED);
        },
      },
    );
  };

  const status = viewStatus(list.query);
  const rows = list.rows ?? [];
  const waitingTab = tab === 'waiting';
  const approvedTab = tab === 'approved';
  // Only rows still on the list count: one that left (a video came in) drops out.
  const liveChecked = checked.filter((id) => rows.some((r) => r.id === id));

  const openRemind = (picked: ThankYouVideo[], bulk: boolean) => {
    setRemindError(null);
    setReminding({ rows: picked, bulk });
  };
  const sendReminders = (ids: string[]) => {
    if (sender.isPending || ids.length === 0 || !reminding || remindError?.locked) return;
    const asked = reminding.rows.map((r) => r.id);
    const { bulk } = reminding;
    setRemindError(null);
    setProgress(null);
    sender.mutate(ids, {
      onSuccess: (result) => {
        setReminding(null);
        setChecked((c) => c.filter((id) => !asked.includes(id)));
        const { text, tone } = remindOutcome(result);
        setToast((t) => ({ text, tone, stamp: (t?.stamp ?? 0) + 1 }));
        // The bulk bar left with the checks: focus goes to the list, not the page.
        if (bulk) requestAnimationFrame(() => regionRef.current?.focus());
      },
      onError: (e) => {
        const kind = remindFailure(e);
        const went = e instanceof RemindStopped ? e.done.sent.length : 0;
        setRemindError(
          kind === 'unknown'
            ? {
                text: went ? THANK_YOU_REMIND.partial(went) : THANK_YOU_REMIND.unknown,
                locked: true,
              }
            : {
                text: kind === 'off' ? THANK_YOU_REMIND.off : ADMIN_ACTION_FAILED,
                locked: false,
              },
        );
      },
    });
  };
  /** Why a row's Give is off: a deleted account, or a gift still being checked. */
  const giveOff = (v: ThankYouVideo) =>
    v.menteeId === null ? G.noAccount : held.includes(v.menteeId) ? G.checking : null;
  /** The rows a gift is for: one per mentee, none being checked; deleted accounts stay, to be named. */
  const giftRows = (picked: ThankYouVideo[]) => {
    const seen = new Set<string>();
    return picked.filter((v) => {
      if (v.menteeId === null) return true;
      if (seen.has(v.menteeId) || held.includes(v.menteeId)) return false;
      seen.add(v.menteeId);
      return true;
    });
  };
  const openGift = (picked: ThankYouVideo[], bulk: boolean) => {
    setGiftError(null);
    setGiving({ picked, rows: giftRows(picked), bulk });
  };
  const giveCredits = (to: ThankYouVideo[]) => {
    if (giver.isPending || to.length === 0 || !giving || giftError?.locked) return;
    const { picked, bulk } = giving;
    const accounts = to.map((v) => v.menteeId!);
    const nameOfAccount = (id: string) => {
      const v = to.find((r) => r.menteeId === id);
      return nameOf(v?.menteeFirst || v?.mentee || '');
    };
    setGiftError(null);
    giver.mutate(
      { userIds: accounts, quantity: THANK_YOU_GIFT_CREDITS, note: THANK_YOU_GIFT_NOTE },
      {
        onSuccess: ({ granted, unresolved }) => {
          setGiving(null);
          // Every row picked, a mentee's second video too: none is left to give again.
          setChecked((c) => c.filter((id) => !picked.some((r) => r.id === id)));
          const { text, tone } = giftOutcome(
            granted.map(nameOfAccount),
            unresolved.map(nameOfAccount),
          );
          setToast((t) => ({ text, tone, stamp: (t?.stamp ?? 0) + 1 }));
          // The bulk bar left with the checks: focus goes to the list, not the page.
          if (bulk) requestAnimationFrame(() => regionRef.current?.focus());
        },
        onError: (e) => {
          if (isGrantUnsure(e)) {
            setGiftError({ text: G.unknown, locked: true });
            setHeld((h) => [...new Set([...h, ...accounts])]);
          } else
            setGiftError({
              text: isNobodyGranted(e) ? G.none : ADMIN_ACTION_FAILED,
              locked: false,
            });
        },
      },
    );
  };
  const selectable = waitingTab || approvedTab;
  const checkedRows = rows.filter((r) => liveChecked.includes(r.id));
  // The bulk gift counts mentees it can give to, as its confirm will.
  const giftable = giftRows(checkedRows).filter((v) => v.menteeId !== null).length;
  // One grant names at most ADMIN_GRANT_RECIPIENTS_MAX people; more would be refused.
  const giftOff =
    giftable > ADMIN_GRANT_RECIPIENTS_MAX
      ? G.tooMany(ADMIN_GRANT_RECIPIENTS_MAX)
      : giftable > 0
        ? null
        : checkedRows.some((v) => v.menteeId !== null)
          ? G.checking
          : G.noAccounts;
  const tabItems = THANK_YOU_TABS.map((t) => ({ ...t, panelId: panelOf(t.value) }));
  const empty = THANK_YOU_EMPTY[tab];

  return (
    <div className={styles.screen}>
      <PageHeader {...ADMIN_PAGES.thankYou} />
      <Tabs items={tabItems} value={tab} onChange={setTab} label={THANK_YOU_TABS_LABEL} />
      {selectable && liveChecked.length > 0 && (
        <AdminBulkBar
          count={liveChecked.length}
          actionLabel={
            waitingTab
              ? T.remindAll(liveChecked.length)
              : giftable > 0
                ? G.giveAll(giftable)
                : G.give
          }
          actionOff={waitingTab ? null : giftOff}
          onClear={() => {
            setChecked([]);
            requestAnimationFrame(() => regionRef.current?.focus());
          }}
          onAction={() => {
            if (waitingTab) openRemind(checkedRows, true);
            else openGift(checkedRows, true);
          }}
        />
      )}
      <div
        id={panelOf(tab)}
        role="tabpanel"
        aria-labelledby={`${panelOf(tab)}-tab`}
        ref={regionRef}
        tabIndex={-1}
        className={styles.region}
      >
        {status === 'loading' && <AdminTableSkeleton label={T.loading} />}
        {status === 'error' && (
          <LoadError
            framed
            illustration="inbox"
            headingLevel={2}
            title={T.error.title}
            body={T.error.body}
            retryLabel={T.error.retry}
            onRetry={() => void list.query.refetch()}
            retrying={list.query.isFetching}
          />
        )}
        {status === 'ready' &&
          (rows.length === 0 ? (
            <div className={adminTable.state}>
              <EmptyState
                illustration="inbox"
                size={120}
                headingLevel={2}
                title={empty.title}
                description={empty.body}
              />
            </div>
          ) : (
            <VideoTable
              rows={rows}
              zone={zone}
              openId={open?.id ?? null}
              onOpen={openReview}
              onRemind={(v) => openRemind([v], false)}
              onGive={(v) => openGift([v], false)}
              giveOff={giveOff}
              thirdColumn={waitingTab ? T.columns.lastReminder : undefined}
              select={
                selectable
                  ? {
                      allLabel: waitingTab ? T.selectAll : T.selectAllApproved,
                      checked: liveChecked,
                      onToggle: (id) => setChecked((c) => toggleId(c, id)),
                      onToggleAll: () =>
                        setChecked((c) =>
                          toggleAllIds(
                            c,
                            rows.map((r) => r.id),
                          ),
                        ),
                    }
                  : undefined
              }
              footer={
                list.more.hasMore || list.more.loadMoreFailed ? (
                  <LoadMore
                    label={T.more}
                    onLoadMore={list.more.loadMore}
                    busy={list.more.loadingMore}
                    error={list.more.loadMoreFailed ? T.moreFailed : null}
                  />
                ) : undefined
              }
            />
          ))}
      </div>
      {open && !deleting && (
        <ReviewDialog
          key={open.id}
          video={open}
          title={R.title(nameOf(open.mentee), nameOf(open.mentor))}
          subtitle={R.subtitle(THANK_YOU_STATUS[open.status], videoLine(open, zone))}
          playback={{
            data: playback.data,
            failed: playback.isError && !playback.isFetching,
            onRetry: () => void playback.refetch(),
          }}
          pending={pending}
          error={error}
          settled={settled}
          onApprove={() => run('approve')}
          onReject={(reason) => run('reject', reason)}
          onDelete={() => {
            setError(null);
            setDeleting(true);
          }}
          onClose={close}
        />
      )}
      {open && deleting && (
        <ConfirmDialog
          title={D.title}
          body={D.body}
          icon="delete"
          tone="danger"
          layout="end"
          keepLabel={D.keep}
          confirmLabel={D.confirm}
          onKeep={() => {
            setDeleting(false);
            setDeleteError(null);
          }}
          onConfirm={() => run('withdraw')}
          pending={pending === 'withdraw'}
          error={deleteError}
          noReplay
        />
      )}
      {reminding && (
        <RemindDialog
          rows={reminding.rows}
          pending={sender.isPending}
          error={remindError?.text ?? null}
          locked={!!remindError?.locked}
          progress={progress}
          onSend={sendReminders}
          onCancel={() => {
            setReminding(null);
            setRemindError(null);
          }}
        />
      )}
      {giving && (
        <PickedConfirm
          rows={giving.rows}
          skip={(v) => v.menteeId === null}
          copy={G}
          body={G.body(resetsOnFor(null))}
          icon="toll"
          pending={giver.isPending}
          error={giftError?.text ?? null}
          locked={!!giftError?.locked}
          onConfirm={giveCredits}
          onCancel={() => {
            setGiving(null);
            setGiftError(null);
          }}
        />
      )}
      <Snackbar message={toast?.text ?? null} stamp={toast?.stamp} tone={toast?.tone} />
    </div>
  );
}

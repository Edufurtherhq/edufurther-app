import { useState } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { PageHeader } from '@/components/molecules/PageHeader/PageHeader';
import type { ShareMethod } from '@/lib/analytics/events';

// Loads on open, not with the dashboard (performance budget), as on the profile.
const ShareProfileModal = lazyPart(
  () =>
    import('@/components/templates/ShareProfileModal/ShareProfileModal').then(
      (m) => m.ShareProfileModal,
    ),
  { close: (p) => p.onClose() },
);

type DashboardHeaderProps = {
  /** First name for the greeting. */
  name: string;
  /** The one-line context under the greeting. */
  subline: string;
  /** Absolute profile URL to share. Empty hides the share button. */
  shareUrl: string;
  /** Mentor's name, for the share message. */
  shareName: string;
  /** The profile link was copied or shared, and how. */
  onShared?: (method: ShareMethod) => void;
  /** Counts a copy or share of the profile (profileShared). */
  countShare: (method: ShareMethod) => void;
};

/**
 * Mentor Dashboard v2 header: greeting + subline, with a "Share profile" button
 * that opens the shared ShareProfileModal (a bottom sheet on phones).
 */
export function DashboardHeader({
  name,
  subline,
  shareUrl,
  shareName,
  onShared,
  countShare,
}: DashboardHeaderProps) {
  const [sharing, setSharing] = useState(false);
  return (
    <>
      <PageHeader
        greeting
        title={`Welcome back, ${name}`}
        subtitle={subline}
        actions={
          shareUrl && (
            <Button
              variant="secondary-outlined"
              size="small"
              aria-haspopup="dialog"
              onClick={() => setSharing(true)}
            >
              Share profile
            </Button>
          )
        }
      />
      {sharing && shareUrl && (
        <ShareProfileModal
          url={shareUrl}
          name={shareName}
          own
          count={countShare}
          onShared={onShared}
          onClose={() => setSharing(false)}
        />
      )}
    </>
  );
}

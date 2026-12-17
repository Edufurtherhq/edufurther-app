'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSwitchRole } from '@/lib/api/data/roleHooks';
import { useViewer } from '@/lib/api/data/viewer';
import { Button } from '@/components/atoms/Button/Button';
import { EmptyState } from '@/components/molecules/EmptyState/EmptyState';
import { FLOW_COPY, MATCH_COPY } from '@/lib/copy/onboarding';
import { MENTOR_ONBOARDING_LIVE, NEW_MENTOR_HOME } from '@/lib/config/auth';
import { roleSwitchFor, viewerRole, type RouteRole } from '@/lib/utils/access';
import { LogoFrame } from '@/components/templates/LogoFrame/LogoFrame';
import { Waiting } from './Waiting';
import styles from './OnboardingScreen.module.css';

/**
 * The role a `role=` link switches a member to before routing, or null
 * (owner, 2026-12-16: the lifecycle email's mentee and mentor links). Only the
 * literal `mentee` or `mentor`, only when it isn't the account's role already,
 * and only where step 1's switch would offer it (`roleSwitchFor`: a fresh
 * account, the other flow on). The step-1 switch still changes it back.
 */
export function linkSwitch(
  viewer: ReturnType<typeof useViewer>,
  query: URLSearchParams,
): RouteRole | null {
  const role = query.get('role');
  if (viewer.kind !== 'member' || (role !== 'mentee' && role !== 'mentor')) return null;
  const to = roleSwitchFor(viewer, viewerRole(viewer));
  return to === role ? to : null;
}

/**
 * Where `/onboarding` sends each viewer. A member goes by the account: a
 * mentor profile, or a mentor sign-up (`signedUpAsMentor`, set by the sign-up
 * flow or a switch). A member's `role=` is spent here (linkSwitch) and dropped
 * from the address; a guest carries it into sign-up and back.
 * Mentor onboarding has its own flag: off, mentors go to their home. On, a
 * new mentor applies; one with a profile goes to their application, which
 * sends an unfinished one back to the steps (PRD F4); an approved mentor has
 * nothing left to do here.
 */
export function onboardingDestination(
  viewer: ReturnType<typeof useViewer>,
  query: URLSearchParams,
): string | null {
  const kept = new URLSearchParams(query);
  if (viewer.kind === 'member') kept.delete('role');
  const keep = kept.toString();
  switch (viewer.kind) {
    case 'loading':
    case 'error':
      return null;
    case 'guest':
      return `/signup?${query.get('role') === 'mentor' ? 'role=mentor&' : ''}next=${encodeURIComponent(`/onboarding${keep ? `?${keep}` : ''}`)}`;
    case 'member':
      if (viewer.isMentor || viewer.signedUpAsMentor) {
        if (!MENTOR_ONBOARDING_LIVE) return NEW_MENTOR_HOME;
        // Approved: the approved screen once (sign-in's rule), then the dashboard.
        if (viewer.isApprovedMentor)
          return viewer.mentorApprovedSeen === false ? '/mentor-application' : '/dashboard';
        const to = viewer.isMentor ? '/mentor-application' : '/onboarding/mentor';
        return `${to}${keep ? `?${keep}` : ''}`;
      }
      return `/onboarding/mentee${keep ? `?${keep}` : ''}`;
    default:
      return '/explore';
  }
}

export function OnboardingEntry() {
  const viewer = useViewer();
  const query = useSearchParams();
  const router = useRouter();
  const params = new URLSearchParams(query.toString());
  const { switchTo } = useSwitchRole(viewer.kind === 'member' ? viewer.id : null);
  // A failed switch routes by the account as it is; step 1's switch is still there.
  const [failed, setFailed] = useState(false);
  const switching = failed ? null : linkSwitch(viewer, params);
  // Once: a re-render while the save is in flight never saves twice.
  const started = useRef(false);
  useEffect(() => {
    if (!switching || started.current) return;
    started.current = true;
    // On success the cached viewer turns to the new role and the next render routes.
    switchTo(switching).catch(() => setFailed(true));
  }, [switching, switchTo]);
  const to = switching ? null : onboardingDestination(viewer, params);
  useEffect(() => {
    if (to) router.replace(to);
  }, [to, router]);
  return (
    <LogoFrame>
      {viewer.kind === 'error' ? (
        // Error before empty: a failed /me never leaves a spinner with no way out.
        <main className={styles.state}>
          <EmptyState
            illustration="forms"
            headingLevel={1}
            title={FLOW_COPY.loadErrorTitle}
            description={FLOW_COPY.loadErrorBody}
            actions={
              <Button size="large" onClick={viewer.retry}>
                {MATCH_COPY.retry}
              </Button>
            }
          />
        </main>
      ) : (
        <Waiting text={FLOW_COPY.loading} hidden />
      )}
    </LogoFrame>
  );
}

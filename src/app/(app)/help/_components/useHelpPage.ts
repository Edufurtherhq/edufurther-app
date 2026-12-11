'use client';

import { HELP_GATE, memberGate, type MemberGateCopy } from '@/app/_shell/MentorGate';
import { useHelpContact } from '@/app/_shell/help/useHelpContact';

/**
 * What the Help pages share: the member gate, then the viewer's role and
 * where "Message the team" goes for them (useHelpContact). `gateCopy` is the
 * page's own guest gate (What's new has its own).
 */
export function useHelpPage(returnTo: string, gateCopy: MemberGateCopy = HELP_GATE) {
  const { viewer, role, contact, messaged } = useHelpContact();
  const gate = memberGate(viewer, returnTo, gateCopy);
  return { viewer, gate, role, contact, messaged };
}

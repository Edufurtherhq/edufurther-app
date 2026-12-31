'use client';

import { useRouter, useSelectedLayoutSegment } from 'next/navigation';
import { Fragment, useEffect, useRef, useState, type RefObject } from 'react';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { Tabs, type TabItem } from '@/components/atoms/Tabs/Tabs';
import { TabPanel } from '@/components/atoms/Tabs/TabPanel';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { PageHeader } from '@/components/molecules/PageHeader/PageHeader';
import { SaveChangesDialog } from '@/components/templates/SaveChangesDialog/SaveChangesDialog';
import { useViewer } from '@/lib/api/data/viewer';
import { MENTOR_SETTINGS_SUB } from '@/lib/copy/mentorSettings';
import { SETTINGS_COPY, TAB_LABELS, type SettingsTab } from '@/lib/copy/settings';
import { memberGate, SETTINGS_GATE } from '@/app/_shell/MentorGate';
import { skipNextRouteFocus } from '@/app/_shell/RouteFocusManager';
import { accessFor, inSetup } from '@/lib/utils/access';
import type { PanelHandle } from './panelHandle';
import { settingsTabs } from './tabs';
import styles from './SettingsScreen.module.css';

const panelId = (t: SettingsTab) => `settings-${t}`;

/**
 * A panel's place while the role or its code loads. Drawn, not said: the page
 * says "Loading your settings" and each panel says its own loading, so one here
 * would be heard twice.
 */
function PanelSkeleton() {
  return (
    <div className={styles.skeletonCard} aria-hidden>
      <Skeleton width="30%" height="24px" />
      <Skeleton width="70%" height="18px" />
      <Skeleton height="40px" radius="md" />
      <Skeleton height="40px" radius="md" />
    </div>
  );
}

// Each panel's code loads when its tab first shows (350 kB first-load budget).
// On demand, so lazyPart's idle preload never brings the other role's panels;
// PANEL_CODE below is what the tab row preloads, for this viewer's tabs only.
const onDemand = { onDemand: true, loading: () => <PanelSkeleton /> };
const BookingPanel = lazyPart(() => import('./BookingPanel').then((m) => m.BookingPanel), onDemand);
const MentorProfilePanel = lazyPart(
  () => import('./MentorProfilePanel').then((m) => m.MentorProfilePanel),
  onDemand,
);
const ExpertisePanel = lazyPart(
  () => import('./ExpertisePanel').then((m) => m.ExpertisePanel),
  onDemand,
);
const LinksPanel = lazyPart(() => import('./LinksPanel').then((m) => m.LinksPanel), onDemand);
const ProfilePanel = lazyPart(() => import('./ProfilePanel').then((m) => m.ProfilePanel), onDemand);
const GoalsPanel = lazyPart(() => import('./GoalsPanel').then((m) => m.GoalsPanel), onDemand);
const EducationPanel = lazyPart(
  () => import('./EducationPanel').then((m) => m.EducationPanel),
  onDemand,
);
const SecurityPanel = lazyPart(
  () => import('./SecurityPanel').then((m) => m.SecurityPanel),
  onDemand,
);

type Preloads = Partial<Record<SettingsTab, { preload: () => Promise<void> }>>;
const PANEL_CODE: Record<'mentor' | 'mentee', Preloads> = {
  mentor: {
    booking: BookingPanel,
    profile: MentorProfilePanel,
    expertise: ExpertisePanel,
    links: LinksPanel,
    security: SecurityPanel,
  },
  mentee: {
    profile: ProfilePanel,
    goals: GoalsPanel,
    education: EducationPanel,
    security: SecurityPanel,
  },
};

/**
 * /settings/[tab] (Mentee Settings.dc.html). Lives in the settings layout, so
 * moving between tabs keeps the screen, and an edit, mounted; a panel mounts,
 * and its code loads, when its tab first shows. Leaving a tab
 * with unsaved changes asks "Save your changes?" first (owner, 2026-10-19).
 * Settings stays in the nav (PRD "App shell and access"), but in the setup
 * lock it has Login and security only, and a declined mentor has no Booking
 * rules (settingsTabs). A mentor gets the mentor tabs (Mentor
 * Settings.dc.html), as each one ships.
 */
export function SettingsScreen() {
  const viewer = useViewer();
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const member = viewer.kind === 'member' ? viewer : null;
  const mentor = !!member?.isMentor;
  const access = accessFor(viewer);
  const { tabs, first } = settingsTabs(mentor, access);
  const setup = inSetup(access);
  // A tab this viewer doesn't have has no panel, so its code never loads.
  const has = (t: SettingsTab) => tabs.includes(t);
  const known = tabs.find((t) => t === segment);
  const tab = known ?? first;
  // One handle per tab with a form: the switch guard asks the one showing.
  // A tab's panel registers here; tabs with nothing to save leave theirs out.
  const profilePanel = useRef<PanelHandle>(null);
  const bookingPanel = useRef<PanelHandle>(null);
  const goalsPanel = useRef<PanelHandle>(null);
  const expertisePanel = useRef<PanelHandle>(null);
  const panels: Partial<Record<SettingsTab, RefObject<PanelHandle | null>>> = {
    profile: profilePanel,
    booking: bookingPanel,
    goals: goalsPanel,
    expertise: expertisePanel,
  };
  const [leaveTo, setLeaveTo] = useState<SettingsTab | null>(null);
  const [leaving, setLeaving] = useState(false);
  // Gone before a save answered (the page moved on): nothing more to do.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // /settings itself, or a tab this role doesn't have (the other role's, or
  // one not built yet): the role's first tab, once the role is known.
  useEffect(() => {
    if (member && !known) {
      // Only /settings itself is a redirect as the page loads: its heading
      // doesn't take focus. A link to another role's tab is a navigation.
      if (!segment) skipNextRouteFocus(`/settings/${first}`);
      router.replace(`/settings/${first}`);
    }
  }, [member, known, first, router, segment]);

  const gate = memberGate(viewer, `/settings/${segment ?? first}`, SETTINGS_GATE);
  if (gate) return gate;

  // The role isn't known yet: nothing role-specific (subline, tabs, panel),
  // so a mentor never sees the mentee's tabs flash first (owner, 2026-10-20).
  if (viewer.kind === 'loading')
    return (
      <div className={styles.screen}>
        {/* Said once, beside the skeleton: the heading stays outside the live region. */}
        <p role="status" className="sr-only">
          {SETTINGS_COPY.loading}
        </p>
        <PageHeader
          title={SETTINGS_COPY.title}
          subtitle={<Skeleton width="320px" height="18px" className={styles.skeletonSub} />}
          busy
        />
        <div className={styles.skeletonRow}>
          <div className={styles.skeletonTabs} aria-hidden>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} width="88px" height="20px" />
            ))}
          </div>
        </div>
        <PanelSkeleton />
      </div>
    );

  // A tab is its own URL, but choosing one keeps focus on the tab, as on every
  // other tab row (WAI-ARIA tabs): no move to the h1 as for a new page.
  const go = (t: SettingsTab) => {
    skipNextRouteFocus(`/settings/${t}`);
    router.push(`/settings/${t}`);
  };
  // At the first sign of a tab switch, so the panel is usually in before the press.
  const preload = () => {
    for (const t of tabs) void PANEL_CODE[mentor ? 'mentor' : 'mentee'][t]?.preload();
  };
  const items: TabItem[] = tabs.map((t) => ({
    value: t,
    label: TAB_LABELS[t],
    panelId: panelId(t),
  }));

  return (
    <div className={styles.screen}>
      <PageHeader
        title={SETTINGS_COPY.title}
        subtitle={setup ? SETTINGS_COPY.setupSub : mentor ? MENTOR_SETTINGS_SUB : SETTINGS_COPY.sub}
      />
      <div onPointerEnter={preload} onFocus={preload}>
        <Tabs
          label={SETTINGS_COPY.tabsLabel}
          items={items}
          value={tab}
          onChange={(v) => {
            const t = v as SettingsTab;
            if (t === tab) return;
            if (panels[tab]?.current?.dirty()) setLeaveTo(t);
            else go(t);
          }}
        />
      </div>

      {/* Keyed by role: a change of role starts afresh, so no panel counts as already shown. */}
      {mentor ? (
        <Fragment key="mentor">
          {has('booking') && (
            <TabPanel id={panelId('booking')} active={tab === 'booking'} keepMounted>
              {member ? <BookingPanel ref={bookingPanel} userId={member.id} /> : null}
            </TabPanel>
          )}
          {has('profile') && (
            <TabPanel id={panelId('profile')} active={tab === 'profile'} keepMounted>
              {member ? <MentorProfilePanel ref={profilePanel} userId={member.id} /> : null}
            </TabPanel>
          )}
          {has('expertise') && (
            <TabPanel id={panelId('expertise')} active={tab === 'expertise'} keepMounted>
              {member ? <ExpertisePanel ref={expertisePanel} userId={member.id} /> : null}
            </TabPanel>
          )}
          {/* Nothing to edit here: only while shown, as on the mentee's. */}
          <TabPanel id={panelId('security')} active={tab === 'security'}>
            {member ? <SecurityPanel userId={member.id} role="mentor" /> : null}
          </TabPanel>
          {has('links') && (
            <TabPanel id={panelId('links')} active={tab === 'links'}>
              {member ? <LinksPanel userId={member.id} /> : null}
            </TabPanel>
          )}
        </Fragment>
      ) : (
        <Fragment key="mentee">
          {has('profile') && (
            <TabPanel id={panelId('profile')} active={tab === 'profile'} keepMounted>
              {member ? (
                <ProfilePanel
                  ref={profilePanel}
                  userId={member.id}
                  coverKey={member.coverKey}
                  photoFocus={member.avatarFocus}
                />
              ) : null}
            </TabPanel>
          )}
          {has('goals') && (
            <TabPanel id={panelId('goals')} active={tab === 'goals'} keepMounted>
              {member ? <GoalsPanel ref={goalsPanel} userId={member.id} /> : null}
            </TabPanel>
          )}
          {/* Every change saves in its modal: nothing to keep while hidden. */}
          {has('education') && (
            <TabPanel id={panelId('education')} active={tab === 'education'}>
              {member ? <EducationPanel userId={member.id} /> : null}
            </TabPanel>
          )}
          {/* Nothing to edit here (the confirm's word is meant to start empty): only while shown. */}
          <TabPanel id={panelId('security')} active={tab === 'security'}>
            {/* A mentor sign-up (no mentor profile yet) reads the mentor's words. */}
            {member ? (
              <SecurityPanel
                userId={member.id}
                role={access.state === 'mentorSetup' ? 'mentor' : 'mentee'}
              />
            ) : null}
          </TabPanel>
        </Fragment>
      )}

      {leaveTo && (
        <SaveChangesDialog
          where={TAB_LABELS[tab]}
          saving={leaving}
          onKeep={() => setLeaveTo(null)}
          onDiscard={() => {
            panels[tab]?.current?.discard();
            setLeaveTo(null);
            go(leaveTo);
          }}
          onSave={async () => {
            setLeaving(true);
            const saved = (await panels[tab]?.current?.save()) ?? false;
            if (!alive.current) return;
            setLeaving(false);
            setLeaveTo(null);
            if (saved) go(leaveTo);
          }}
        />
      )}
    </div>
  );
}

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';
import {
  forwardRef,
  useImperativeHandle,
  useState,
  type ComponentType,
  type RefAttributes,
} from 'react';
import { flags, resetFlags, viewers } from '@/app/_shell/lockedPage.harness';
import { LOAD_FAILED_COPY } from '@/lib/copy/loadFailed';
import { useLeaveGuard } from '@/lib/utils/leaveGuard';
import type { Viewer } from '@/types/mentor';
import type { PanelHandle } from './panelHandle';

// The real next/dynamic (vitest.setup makes it eager): a panel's code is still
// on its way, or never arrives, and the rest of Settings carries on.
vi.mock('next/dynamic', async () => {
  const mod = (await import('next/dist/shared/lib/app-dynamic')) as { default: unknown };
  return { default: mod.default };
});
let segment: string | null;
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push }),
  useSelectedLayoutSegment: () => segment,
}));
vi.mock('@/app/_shell/RouteFocusManager', () => ({ skipNextRouteFocus: () => {} }));
let viewer: Viewer;
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => viewer }));
vi.mock('@/lib/config/auth', async (orig) =>
  (await import('@/app/_shell/lockedPage.harness')).authFlags(await orig()),
);

const PANELS = [
  'BookingPanel',
  'EducationPanel',
  'ExpertisePanel',
  'GoalsPanel',
  'LinksPanel',
  'MentorProfilePanel',
  'ProfilePanel',
  'SecurityPanel',
] as const;
type Name = (typeof PANELS)[number];
type Panel = ComponentType<RefAttributes<PanelHandle>>;
// lazyPart's loaders resolve with these, so a promise here is the code's wait.
const code = vi.hoisted(() => {
  const asks = new Map<string, Mock<() => unknown>>();
  return (name: string) => {
    if (!asks.has(name)) asks.set(name, vi.fn());
    return asks.get(name)!;
  };
});
vi.mock('./BookingPanel', () => ({
  get BookingPanel() {
    return code('BookingPanel')();
  },
}));
vi.mock('./EducationPanel', () => ({
  get EducationPanel() {
    return code('EducationPanel')();
  },
}));
vi.mock('./ExpertisePanel', () => ({
  get ExpertisePanel() {
    return code('ExpertisePanel')();
  },
}));
vi.mock('./GoalsPanel', () => ({
  get GoalsPanel() {
    return code('GoalsPanel')();
  },
}));
vi.mock('./LinksPanel', () => ({
  get LinksPanel() {
    return code('LinksPanel')();
  },
}));
vi.mock('./MentorProfilePanel', () => ({
  get MentorProfilePanel() {
    return code('MentorProfilePanel')();
  },
}));
vi.mock('./ProfilePanel', () => ({
  get ProfilePanel() {
    return code('ProfilePanel')();
  },
}));
vi.mock('./SecurityPanel', () => ({
  get SecurityPanel() {
    return code('SecurityPanel')();
  },
}));

const saved = vi.fn();
/** A panel with one field, guarding it as the real ones do. */
const makePanel = (name: Name): Panel =>
  forwardRef<PanelHandle>(function Form(_props, ref) {
    const [text, setText] = useState('');
    const save = async () => {
      saved(name, text);
      return true;
    };
    useImperativeHandle(ref, () => ({ dirty: () => text !== '', save, discard: () => {} }));
    useLeaveGuard(text !== '', name, save);
    return <input aria-label={name} value={text} onChange={(e) => setText(e.target.value)} />;
  });

const asked = () => PANELS.filter((p) => code(p).mock.calls.length > 0);
const field = (name: Name) => screen.findByRole('textbox', { name });
const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 20)));

/**
 * A fresh module each time: a lazy part keeps the code once it has it. With
 * lazyPart's own preload on, as in production (vitest.setup turns it off): the
 * first pointer on any button brings every part that isn't on demand.
 */
async function open() {
  vi.resetModules();
  vi.stubGlobal('__EF_NO_PRELOAD__', false);
  const { SettingsScreen } = await import('./SettingsScreen');
  vi.unstubAllGlobals();
  const ui = () => (
    <>
      <button type="button">Elsewhere</button>
      <SettingsScreen />
    </>
  );
  const view = render(ui());
  return {
    /** The route or the viewer changed, as the router and /me make it. */
    go: (next: { tab?: string; viewer?: Viewer }) => {
      if (next.tab) segment = next.tab;
      if (next.viewer) viewer = next.viewer;
      view.rerender(ui());
    },
  };
}

beforeEach(() => {
  sessionStorage.clear();
  resetFlags();
  push.mockReset();
  saved.mockReset();
  viewer = viewers.menteeFinished;
  segment = 'profile';
  for (const p of PANELS) {
    const Panel = makePanel(p);
    code(p)
      .mockReset()
      .mockImplementation(() => Promise.resolve(Panel));
  }
});

const MENTEE: Name[] = ['EducationPanel', 'GoalsPanel', 'ProfilePanel', 'SecurityPanel'];
const MENTOR: Name[] = [
  'BookingPanel',
  'ExpertisePanel',
  'LinksPanel',
  'MentorProfilePanel',
  'SecurityPanel',
];

describe('which panels’ code is asked for', () => {
  it.each([
    ['a mentee', viewers.menteeFinished, 'goals', 'GoalsPanel'],
    ['a mentor', viewers.mentorApproved, 'booking', 'BookingPanel'],
    ['a mentor on Profile', viewers.mentorApproved, 'profile', 'MentorProfilePanel'],
  ] as const)(
    '%s: only the shown one’s, even once idle parts preload',
    async (_who, v, tab, name) => {
      viewer = v;
      segment = tab;
      await open();
      expect(await field(name)).toBeVisible();
      await userEvent.hover(screen.getByRole('button', { name: 'Elsewhere' }));
      await settle();
      expect(asked()).toEqual([name]);
    },
  );

  it('none until the role is known, and never the mentee’s for a mentor on /settings', async () => {
    viewer = { kind: 'loading', signedIn: true };
    segment = null;
    const page = await open();
    await userEvent.hover(screen.getByRole('button', { name: 'Elsewhere' }));
    await settle();
    expect(asked()).toEqual([]);
    page.go({ viewer: viewers.mentorApproved });
    expect(await field('BookingPanel')).toBeVisible();
    await settle();
    expect(asked()).toEqual(['BookingPanel']);
  });

  it.each([
    ['a mentee', viewers.menteeFinished, MENTEE],
    ['a mentor', viewers.mentorApproved, MENTOR],
    ['a declined mentor', viewers.mentorDeclined, MENTOR.filter((p) => p !== 'BookingPanel')],
    ['an unfinished mentee', viewers.menteeUnfinished, ['SecurityPanel']],
  ] as const)(
    'pointing at the tab row brings the rest of %s’s, no others',
    async (_who, v, all) => {
      flags.onboarding = true;
      flags.mentor = true;
      viewer = v;
      segment = 'security';
      await open();
      await field('SecurityPanel');
      expect(asked()).toEqual(['SecurityPanel']);
      await userEvent.hover(screen.getByRole('tablist'));
      await settle();
      expect(asked()).toEqual(all);
    },
  );

  it('so does focus on it; the tab then shows its panel at once, and keeps focus', async () => {
    const page = await open();
    await field('ProfilePanel');
    act(() => screen.getByRole('tab', { name: 'Profile' }).focus());
    await settle();
    expect(asked()).toEqual(MENTEE);
    await userEvent.keyboard('{ArrowRight}');
    expect(push).toHaveBeenCalledWith('/settings/goals');
    page.go({ tab: 'goals' });
    // No wait: the code was already in.
    expect(screen.getByRole('textbox', { name: 'GoalsPanel' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Goals' })).toHaveFocus();
  });

  it('a change of role starts afresh: only the shown panel’s', async () => {
    const page = await open();
    await field('ProfilePanel');
    page.go({ viewer: viewers.mentorApproved });
    expect(await field('MentorProfilePanel')).toBeVisible();
    await settle();
    expect(asked()).toEqual(['MentorProfilePanel', 'ProfilePanel']);
  });
});

it('while the code loads nothing extra is said (the panel says its own); once in, the switch guard reaches it', async () => {
  let arrive!: (c: Panel) => void;
  code('ProfilePanel').mockReturnValue(new Promise<Panel>((r) => (arrive = r)));
  await open();
  expect(screen.getByRole('tabpanel', { name: 'Profile' })).not.toBeEmptyDOMElement();
  expect(screen.queryByRole('status')).toBeNull();
  await act(async () => arrive(makePanel('ProfilePanel')));
  await userEvent.type(await field('ProfilePanel'), 'Ada');
  await userEvent.click(screen.getByRole('tab', { name: 'Goals' }));
  const dialog = screen.getByRole('alertdialog', { name: 'Save your changes?' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save and continue' }));
  expect(saved).toHaveBeenCalledWith('ProfilePanel', 'Ada');
  await waitFor(() => expect(push).toHaveBeenCalledWith('/settings/goals'));
});

it('typed but unsaved changes stay through other tabs, and the browser still warns on leaving', async () => {
  const warned = () => {
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const page = await open();
  const input = await field('ProfilePanel');
  expect(warned()).toBe(false);
  await userEvent.type(input, 'Ada');
  page.go({ tab: 'goals' });
  await field('GoalsPanel');
  expect(input).not.toBeVisible();
  expect(warned()).toBe(true);
  page.go({ tab: 'profile' });
  expect(screen.getByRole('textbox', { name: 'ProfilePanel' })).toHaveValue('Ada');
});

it('a panel that can’t load says so in its place; the tabs work, and Try again brings it', async () => {
  code('ProfilePanel').mockImplementation(() => Promise.reject(new Error('offline')));
  const page = await open();
  const said = await screen.findByText(LOAD_FAILED_COPY.inline, {}, { timeout: 3000 });
  expect(screen.getByRole('tabpanel', { name: 'Profile' })).toContainElement(said);
  await userEvent.click(screen.getByRole('tab', { name: 'Goals' }));
  expect(push).toHaveBeenCalledWith('/settings/goals');
  page.go({ tab: 'goals' });
  expect(await field('GoalsPanel')).toBeVisible();
  page.go({ tab: 'profile' });
  code('ProfilePanel').mockImplementation(() => Promise.resolve(makePanel('ProfilePanel')));
  await userEvent.click(screen.getByRole('button', { name: LOAD_FAILED_COPY.tryAgain }));
  expect(await field('ProfilePanel')).toBeVisible();
});

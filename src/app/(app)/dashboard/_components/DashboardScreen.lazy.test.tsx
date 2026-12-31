import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { viewers } from '@/app/_shell/lockedPage.harness';
import type { MentorDashboard } from '@/lib/api/data/dashboard';
import type { StatsQuery } from '@/lib/api/data/mentorStats';
import { LOAD_FAILED_COPY } from '@/lib/copy/loadFailed';
import { makeDashboard, remote } from './dashboardScreen.harness';

// The real next/dynamic (vitest.setup makes it eager): a part's code is still
// on its way, or never arrives, and the rest of the dashboard carries on.
vi.mock('next/dynamic', async () => {
  const mod = (await import('next/dist/shared/lib/app-dynamic')) as { default: unknown };
  return { default: mod.default };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/app/_shell/useAppShell', () => ({
  useAppShell: () => ({
    viewer: viewers.mentorApproved,
    member: viewers.mentorApproved,
    chrome: 'member',
  }),
}));
vi.mock('@/app/_shell/useSetupDetour', () => ({ useSetupDetour: () => null }));
vi.mock('@/app/_shell/useCalendarReconnect', () => ({
  useCalendarReconnect: () => ({ show: false }),
}));
vi.mock('./ApprovedToast', () => ({ ApprovedToast: () => null }));
vi.mock('@/app/(app)/wrap/WrapLetterFromUrl', () => ({ WrapLetterFromUrl: () => null }));
let wrapReady = true;
vi.mock('@/app/(app)/wrap/_home/WrapHomeEntry', () => ({
  WrapHomeEntry: () => null,
  useWrapHomeReady: () => wrapReady,
}));
vi.mock('@/lib/api/data/wraps', () => ({
  useWrapsCurrent: () => ({ data: [], isLoading: false, error: null, retry: () => {} }),
}));
vi.mock('@/lib/api/data/mentorStatus', () => ({
  useMentorStatus: () => ({ data: null, isLoading: false, error: null, retry: vi.fn() }),
}));
let dash: MentorDashboard;
vi.mock('@/lib/api/data/dashboard', () => ({ useMentorDashboard: () => dash }));
vi.mock('@/lib/api/data/mentorStats', () => ({
  useMentorMonthlyStats: () => ({
    data: { months: ['2026-11', '2026-12'], completed: [1, 2], canceled: [0, 0], missed: [0, 0] },
    isLoading: false,
    error: null,
    retry: vi.fn(),
  }),
}));
vi.mock('./KpiGrid', () => ({ KpiGrid: () => <div data-testid="kpis" /> }));
vi.mock('./NextSessionCard', () => ({ NextSessionCard: () => <div data-testid="next" /> }));
vi.mock('./SessionQuality', () => ({
  SessionQuality: ({ statsQuery }: { statsQuery: StatsQuery }) => (
    <div data-testid="quality">{JSON.stringify(statsQuery)}</div>
  ),
}));

// lazyPart's loaders resolve with these, so a promise here is the code's wait.
const code = vi.hoisted(() => ({ hero: vi.fn(), chart: vi.fn() }));
vi.mock('./NewMentorHero', () => ({
  get NewMentorHero() {
    return code.hero();
  },
}));
vi.mock('@/components/organisms/PerformanceChart/PerformanceChart', async (orig) => {
  const real =
    await orig<typeof import('@/components/organisms/PerformanceChart/PerformanceChart')>();
  return {
    get PerformanceChart() {
      return code.chart(real.PerformanceChart);
    },
  };
});
const Hero = ({ stage }: { stage: string }) => <p>Hero: {stage}</p>;

/** A fresh module each time: a lazy part keeps the code once it has it. */
async function renderScreen() {
  vi.resetModules();
  const { DashboardScreen } = await import('./DashboardScreen');
  return render(<DashboardScreen />);
}

beforeEach(() => {
  sessionStorage.clear();
  wrapReady = true;
  code.hero.mockReset().mockImplementation(() => Promise.resolve(Hero));
  code.chart.mockReset().mockImplementation((Chart: unknown) => Promise.resolve(Chart));
});

describe('the new-mentor hero’s code', () => {
  it('the hero’s placeholder holds its place, under the banner, until the code is in', async () => {
    let arrive!: (c: typeof Hero) => void;
    code.hero.mockReturnValue(new Promise((r) => (arrive = r)));
    dash = makeDashboard('noBookings');
    await renderScreen();
    expect(screen.getByRole('status', { busy: true })).toHaveTextContent('Loading your bookings');
    expect(screen.getByRole('region', { name: 'Account setup' })).toBeInTheDocument();
    await act(async () => arrive(Hero));
    expect(await screen.findByText('Hero: noBookings')).toBeInTheDocument();
    expect(screen.queryByText('Loading your bookings')).toBeNull();
  });

  it('is asked for while the bookings that pick the stage, or the wrap, still load', async () => {
    wrapReady = false;
    dash = makeDashboard(null, { nextSession: { ...remote, isLoading: true } });
    await renderScreen();
    expect(screen.getByText('Loading your dashboard')).toBeInTheDocument();
    await vi.waitFor(() => expect(code.hero).toHaveBeenCalled());
  });

  it.each(['active', 'notReady'] as const)('is never asked for at %s', async (stage) => {
    const user = userEvent.setup();
    // lazyPart's own preload on, as in production (vitest.setup turns it off):
    // the first pointer on a button brings every part that isn't on demand.
    vi.stubGlobal('__EF_NO_PRELOAD__', false);
    dash = makeDashboard(stage);
    await renderScreen();
    vi.unstubAllGlobals();
    await user.hover(screen.getByRole('button', { name: 'Share profile' }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(code.hero).not.toHaveBeenCalled();
  });

  it('a hero that can’t load says so in its place; the rest works, and Try again brings it', async () => {
    const user = userEvent.setup();
    code.hero.mockImplementation(() => Promise.reject(new Error('offline')));
    dash = makeDashboard('noBookings');
    await renderScreen();
    expect(await screen.findByText(LOAD_FAILED_COPY.inline, {}, { timeout: 3000 })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Welcome back, Gbenga' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Account setup' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share profile' })).toBeEnabled();
    code.hero.mockImplementation(() => Promise.resolve(Hero));
    await user.click(screen.getByRole('button', { name: LOAD_FAILED_COPY.tryAgain }));
    expect(await screen.findByText('Hero: noBookings')).toBeInTheDocument();
  });
});

describe('the performance chart’s code', () => {
  it('a chart that can’t load leaves the figures, next session and quality card', async () => {
    code.chart.mockImplementation(() => Promise.reject(new Error('offline')));
    dash = makeDashboard('active', {}, false);
    await renderScreen();
    expect(await screen.findByText(LOAD_FAILED_COPY.inline, {}, { timeout: 3000 })).toBeVisible();
    for (const id of ['kpis', 'next']) expect(screen.getByTestId(id)).toBeInTheDocument();
    // The quality card keeps the chart's own default range, six months.
    expect(screen.getByTestId('quality')).toHaveTextContent('{"windowDays":180}');
  });

  it('once in, its range still drives the quality card', async () => {
    const user = userEvent.setup();
    dash = makeDashboard('active', {}, false);
    await renderScreen();
    await user.click(await screen.findByRole('radio', { name: '12M' }));
    expect(screen.getByTestId('quality')).toHaveTextContent('{"windowDays":365}');
  });
});

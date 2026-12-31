import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LOAD_FAILED_COPY } from '@/lib/copy/loadFailed';
import * as stats from '@/lib/api/data/mentorStats';

// The real next/dynamic (vitest.setup makes it eager): the chart's code is
// still on its way, or never arrives.
vi.mock('next/dynamic', async () => {
  const mod = (await import('next/dist/shared/lib/app-dynamic')) as { default: unknown };
  return { default: mod.default };
});
vi.mock('@/lib/api/data/mentorStats');
const chart = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('@/components/organisms/PerformanceChart/PerformanceChart', () => ({
  // lazyPart's loader resolves with this, so a promise here is the code's wait.
  get PerformanceChart() {
    return chart.load();
  },
}));
const Chart = () => <p>The chart</p>;

const mockHook = (over: Partial<ReturnType<typeof stats.useMentorMonthlyStats>> = {}) =>
  vi.mocked(stats.useMentorMonthlyStats).mockReturnValue({
    data: { months: [], completed: [], canceled: [], missed: [] },
    isLoading: false,
    error: null,
    retry: vi.fn(),
    ...over,
  });

/** A fresh module each time: a lazy part keeps the code once it has it. */
async function section() {
  vi.resetModules();
  return (await import('./PerformanceSection')).PerformanceSection;
}

beforeEach(() => {
  sessionStorage.clear();
  chart.load.mockReset();
});

describe('PerformanceSection: the chart’s code', () => {
  it('one frame holds the place from the figures’ wait to the code’s, then the chart', async () => {
    let arrive!: (c: typeof Chart) => void;
    chart.load.mockReturnValue(new Promise((r) => (arrive = r)));
    const Section = await section();
    mockHook({ isLoading: true });
    const { container, rerender } = render(<Section userId="m1" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading your session performance');
    const frame = container.innerHTML;
    mockHook();
    rerender(<Section userId="m1" />);
    // The same markup, so the same height: nothing moves between the two waits.
    expect(container.innerHTML).toBe(frame);
    await act(async () => arrive(Chart));
    expect(await screen.findByText('The chart')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('asks for the figures and the code together, neither waiting on the other', async () => {
    chart.load.mockReturnValue(new Promise(() => {}));
    const Section = await section();
    const hook = mockHook({ isLoading: true });
    render(<Section userId="m1" />);
    expect(hook).toHaveBeenCalledWith('m1', 60);
    await vi.waitFor(() => expect(chart.load).toHaveBeenCalled());
  });

  it('a chart that can’t load says so in its place, and Try again brings it', async () => {
    const user = userEvent.setup();
    chart.load.mockImplementation(() => Promise.reject(new Error('offline')));
    const Section = await section();
    mockHook();
    render(<Section userId="m1" />);
    expect(await screen.findByText(LOAD_FAILED_COPY.inline, {}, { timeout: 3000 })).toBeVisible();
    chart.load.mockImplementation(() => Promise.resolve(Chart));
    await user.click(screen.getByRole('button', { name: LOAD_FAILED_COPY.tryAgain }));
    expect(await screen.findByText('The chart')).toBeInTheDocument();
    expect(screen.queryByText(LOAD_FAILED_COPY.inline)).toBeNull();
  });
});

import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { cachedViewer, meEntry, seedMe } from '@/lib/api/data/_test/meEntry';
import type { ViewerPatch } from '@/lib/api/data/me';
import type { Viewer } from '@/types/mentor';

// The lifecycle email's role links (owner, 2026-12-16): both flows on, as in production.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_ONBOARDING_ENABLED = 'true';
  process.env.NEXT_PUBLIC_MENTOR_ONBOARDING_ENABLED = 'true';
});
const { OnboardingEntry } = await import('./OnboardingEntry');

const PATCH = vi.fn();
const replace = vi.fn();
let search = '';
vi.mock('@/lib/api/data/http', () => ({ api: { PATCH: (...a: unknown[]) => PATCH(...a) } }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(search),
}));

let qc: QueryClient;
const AUTH = 'auth-1';
// The cached viewer, so a switch's patch shows as it would on the page.
vi.mock('@/lib/api/data/viewer', async (orig) => ({
  ...(await orig<typeof import('@/lib/api/data/viewer')>()),
  useViewer: () => cachedViewer(qc, AUTH),
}));

type Member = Extract<Viewer, { kind: 'member' }>;
const fresh = (over: Partial<Member> = {}): Member => ({
  kind: 'member',
  id: 'u1',
  firstName: 'Ada',
  initials: 'AO',
  isMentee: false,
  isApprovedMentor: false,
  isMentor: false,
  onboardingStarted: false,
  onboardingComplete: false,
  completedSessions: 0,
  credits: null,
  ...over,
});

function open(viewer: Member, query: string) {
  search = query;
  qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  seedMe(qc, AUTH, meEntry({ id: viewer.id }, viewer as ViewerPatch));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return render(<OnboardingEntry />, { wrapper });
}

const ok = () => ({ response: new Response(null, { status: 200 }) });

beforeEach(() => {
  PATCH.mockReset();
  replace.mockReset();
});

describe('OnboardingEntry: role links (owner, 2026-12-16)', () => {
  it('role=mentor on a fresh mentee: saves mentor once, then opens the mentor steps', async () => {
    let resolve!: (v: unknown) => void;
    PATCH.mockReturnValue(new Promise((r) => (resolve = r)));
    const { rerender } = open(fresh(), 'role=mentor');
    // Nothing routes while the role saves.
    rerender(<OnboardingEntry />);
    expect(replace).not.toHaveBeenCalled();
    resolve(ok());
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/onboarding/mentor'));
    expect(PATCH).toHaveBeenCalledTimes(1);
    expect(PATCH).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ body: { primary_role: 'mentor' } }),
    );
  });

  it('role=mentee on a fresh mentor sign-up: saves mentee, opens mentee setup', async () => {
    PATCH.mockResolvedValue(ok());
    open(fresh({ signedUpAsMentor: true }), 'role=mentee');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/onboarding/mentee'));
    expect(PATCH).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ body: { primary_role: 'mentee' } }),
    );
  });

  it('a failed save routes by the account as it is, the param dropped', async () => {
    PATCH.mockRejectedValue(new Error('down'));
    open(fresh(), 'role=mentor&for=ada');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/onboarding/mentee?for=ada'));
    expect(PATCH).toHaveBeenCalledTimes(1);
  });

  it('a started account is never switched: its own setup, the param dropped', async () => {
    open(fresh({ onboardingStarted: true }), 'role=mentor');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/onboarding/mentee'));
    expect(PATCH).not.toHaveBeenCalled();
  });

  it('the account’s own role or an unknown value saves nothing', async () => {
    open(fresh(), 'role=mentee');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/onboarding/mentee'));
    open(fresh(), 'role=admin');
    await waitFor(() => expect(replace).toHaveBeenLastCalledWith('/onboarding/mentee'));
    expect(PATCH).not.toHaveBeenCalled();
  });
});

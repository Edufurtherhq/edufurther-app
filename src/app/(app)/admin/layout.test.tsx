import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import type { Viewer } from '@/types/mentor';

const h = vi.hoisted(() => ({ viewer: { kind: 'loading', signedIn: true } as Viewer }));
const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
);
vi.mock('next/navigation', () => ({ notFound, usePathname: () => '/admin/mentors' }));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => h.viewer }));

const { default: AdminLayout } = await import('./layout');

const member = (over: object): Viewer =>
  ({
    kind: 'member',
    id: 'u1',
    firstName: 'Ada',
    initials: 'AO',
    isMentee: true,
    isApprovedMentor: false,
    isMentor: false,
    completedSessions: 0,
    credits: null,
    ...over,
  }) as Viewer;

const page = () =>
  render(
    <AdminLayout>
      <p>Admin page</p>
    </AdminLayout>,
  );

describe('the /admin gate (Admin PRD, Access)', () => {
  beforeEach(() => {
    notFound.mockClear();
  });

  it('while /me loads, a neutral skeleton and nothing admin', () => {
    h.viewer = { kind: 'loading', signedIn: true };
    page();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(screen.queryByText('Admin page')).toBeNull();
    expect(notFound).not.toHaveBeenCalled();
  });

  it.each([
    ['a guest', { kind: 'guest' } as Viewer],
    ['a mentee', member({})],
    ['a mentor', member({ isMentor: true, isApprovedMentor: true })],
  ])('%s gets the not-found page', (_who, viewer) => {
    h.viewer = viewer;
    expect(page).toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalled();
  });

  it('a platform admin sees the page', () => {
    h.viewer = member({ isAdmin: true, adminRole: 'super_admin' });
    page();
    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });
});

describe('admin dialogs and drawers stay out of a session replay', () => {
  // They portal to <body>, outside this layout's block: each one asks for its own.
  it('every ModalShell, ConfirmDialog and SideDrawer under admin/ sets noReplay', () => {
    const dir = join(process.cwd(), 'src/app/(app)/admin');
    const files = (readdirSync(dir, { recursive: true }) as string[]).filter(
      (f) => f.endsWith('.tsx') && !/\.(test|stories)\.tsx$/.test(f),
    );
    // The opening tag, `=>` in its props included.
    const OPEN = /<(ModalShell|ConfirmDialog|SideDrawer)\b(?:=>|[^>])*>/g;
    const tags = files.flatMap((f) =>
      [...readFileSync(join(dir, f), 'utf8').matchAll(OPEN)].map((m) => [f, m[0]] as const),
    );
    expect(tags.length).toBeGreaterThanOrEqual(8);
    expect(tags.filter(([, tag]) => !/\bnoReplay\b/.test(tag)).map(([f]) => f)).toEqual([]);
  });
});

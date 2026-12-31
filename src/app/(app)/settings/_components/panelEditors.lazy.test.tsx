import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType } from 'react';
import { LOAD_FAILED_COPY } from '@/lib/copy/loadFailed';
import { EDUCATION_COPY } from '@/lib/copy/settings';
import type { EducationEntry, MentorProfile } from '@/types/mentor';

// The dialogs Expertise and Education open load on open: the real next/dynamic
// (vitest.setup makes it eager) and the real dialogs, so focus is the real one.
vi.mock('next/dynamic', async () => {
  const mod = (await import('next/dist/shared/lib/app-dynamic')) as { default: unknown };
  return { default: mod.default };
});

const code = vi.hoisted(() => ({ item: vi.fn(), remove: vi.fn(), education: vi.fn() }));
vi.mock('@/app/_profile/OwnerItemEditor', async (orig) => {
  const real = await orig<typeof import('@/app/_profile/OwnerItemEditor')>();
  return {
    get OwnerItemEditor() {
      return code.item(real.OwnerItemEditor);
    },
  };
});
vi.mock('@/app/_profile/OwnerEntryDelete', async (orig) => {
  const real = await orig<typeof import('@/app/_profile/OwnerEntryDelete')>();
  return {
    get OwnerEntryDelete() {
      return code.remove(real.OwnerEntryDelete);
    },
  };
});
vi.mock('@/app/_profile/EducationEditor', async (orig) => {
  const real = await orig<typeof import('@/app/_profile/EducationEditor')>();
  return {
    ...real,
    get EducationEditor() {
      return code.education(real.EducationEditor);
    },
  };
});

let profile: MentorProfile;
let entries: EducationEntry[];
vi.mock('@/lib/api/data/mentorSettings', async (orig) => ({
  ...(await orig<typeof import('@/lib/api/data/mentorSettings')>()),
  useMentorSettings: () => ({ status: 'ready', profile, retry: vi.fn() }),
  useGuideCountries: () => ({ countries: [], status: 'ready', retry: vi.fn() }),
  useSaveGuideCountries: () => ({ isPending: false, error: null, reset: vi.fn() }),
}));
vi.mock('@/lib/api/data/profileEntries', async (orig) => {
  const idle = { saving: false, removing: false, error: null, reset: vi.fn() };
  return {
    ...(await orig<typeof import('@/lib/api/data/profileEntries')>()),
    useOwnEducation: () => ({
      status: 'ready',
      entries,
      retry: vi.fn(),
      retrying: false,
      failures: 0,
    }),
    useAwardEdit: () => ({
      ...idle,
      removeAward: (_id: string, done: () => void) => {
        profile = { ...profile, awards: [] };
        done();
      },
    }),
    useEducationEdit: () => idle,
  };
});
vi.mock('@/lib/api/data/catalog', () => ({
  useCountries: () => ({
    countries: [{ id: 'canada', label: 'Canada' }],
    status: 'ready',
    retry: vi.fn(),
  }),
  useFieldsOfStudy: () => null,
  useDegreeLevels: () => ({ levels: [], status: 'ready', retry: vi.fn() }),
}));
vi.mock('@/lib/api/data/mentorApplication', () => ({
  useInstitutionSearch: () => ({
    options: [],
    term: '',
    isLoading: false,
    isError: false,
    retry: vi.fn(),
  }),
}));

const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 20)));
const button = (name: string) => screen.getByRole('button', { name });

/**
 * A fresh module each time (a lazy part keeps its code), with lazyPart's own
 * preload on, as in production: the first pointer on a button brings every
 * part this panel registered.
 */
async function open(name: 'ExpertisePanel' | 'EducationPanel') {
  vi.resetModules();
  // The dialogs' own imports in first: a slow one would outlast lazyPart's idle wait.
  await Promise.all([
    import('@/app/_profile/OwnerItemEditor'),
    import('@/app/_profile/OwnerEntryDelete'),
    import('@/app/_profile/EducationEditor'),
  ]);
  vi.stubGlobal('__EF_NO_PRELOAD__', false);
  const Panel: ComponentType<{ userId: string }> =
    name === 'ExpertisePanel'
      ? (await import('./ExpertisePanel')).ExpertisePanel
      : (await import('./EducationPanel')).EducationPanel;
  const { LazyPartFailures } = await import('@/components/molecules/LazyPart/lazyPart');
  vi.unstubAllGlobals();
  render(
    <>
      <Panel userId="u1" />
      <LazyPartFailures />
    </>,
  );
}

beforeEach(() => {
  sessionStorage.clear();
  for (const c of Object.values(code))
    c.mockReset().mockImplementation((real: unknown) => Promise.resolve(real));
  entries = [];
  profile = {
    mentor: { id: 'u1', topics: [] },
    awards: [{ id: 'a1', title: 'Chevening', meta: null, funding: 'full', values: {} }],
  } as unknown as MentorProfile;
});

describe('Expertise', () => {
  it('opens without either dialog’s code; a hover brings this mentor’s', async () => {
    await open('ExpertisePanel');
    await settle();
    expect(code.item).not.toHaveBeenCalled();
    expect(code.remove).not.toHaveBeenCalled();
    await userEvent.hover(button('Add award'));
    await waitFor(() => expect(code.item).toHaveBeenCalled());
    expect(code.remove).toHaveBeenCalled();
  });

  it('the editor: the opener keeps focus while its code loads, and has it back on close', async () => {
    let arrive!: () => void;
    code.item.mockImplementation((real: unknown) => new Promise((r) => (arrive = () => r(real))));
    await open('ExpertisePanel');
    await userEvent.click(button('Add award'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(button('Add award')).toHaveFocus();
    await act(async () => arrive());
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(button('Add award')).toHaveFocus();
  });

  it('the delete: Keep it gives focus back to the row; deleting moves it to the card’s heading', async () => {
    await open('ExpertisePanel');
    await userEvent.click(button('Delete Chevening'));
    const confirm = await screen.findByRole('alertdialog', { name: 'Delete this award?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Keep it' }));
    expect(button('Delete Chevening')).toHaveFocus();
    await userEvent.click(button('Delete Chevening'));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete award' }));
    expect(screen.getByText('Award deleted')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete Chevening' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Scholarships and awards' })).toHaveFocus();
  });

  it.each([
    ['editor', 'item', 'Add award', 'dialog'],
    ['delete', 'remove', 'Delete Chevening', 'alertdialog'],
  ] as const)(
    'a failed %s load: unsaved countries and focus stay, and the next press opens it',
    async (_what, part, opener, role) => {
      code[part].mockImplementation(() => Promise.reject(new Error('offline')));
      await open('ExpertisePanel');
      await userEvent.click(button('Canada'));
      await userEvent.click(button(opener));
      expect(await screen.findByText(LOAD_FAILED_COPY.online, {}, { timeout: 3000 })).toBeVisible();
      expect(button(opener)).toHaveFocus();
      expect(button('Canada')).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();
      code[part].mockImplementation((real: unknown) => Promise.resolve(real));
      await userEvent.click(button(opener));
      expect(await screen.findByRole(role)).toBeVisible();
    },
  );
});

describe('Education (a mentee’s)', () => {
  it('opens without the editor’s code; a hover brings it, never the mentor’s editors', async () => {
    await open('EducationPanel');
    await settle();
    expect(code.education).not.toHaveBeenCalled();
    await userEvent.hover(button(EDUCATION_COPY.add));
    await waitFor(() => expect(code.education).toHaveBeenCalled());
    await settle();
    expect(code.item).not.toHaveBeenCalled();
    expect(code.remove).not.toHaveBeenCalled();
  });

  it('focus is back on Add after closing, and after a failed load, which the next press retries', async () => {
    code.education.mockImplementation(() => Promise.reject(new Error('offline')));
    await open('EducationPanel');
    await userEvent.click(button(EDUCATION_COPY.add));
    expect(await screen.findByText(LOAD_FAILED_COPY.online, {}, { timeout: 3000 })).toBeVisible();
    expect(button(EDUCATION_COPY.add)).toHaveFocus();
    code.education.mockImplementation((real: unknown) => Promise.resolve(real));
    await userEvent.click(button(EDUCATION_COPY.add));
    expect(await screen.findByRole('dialog', { name: 'Add education' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(button(EDUCATION_COPY.add)).toHaveFocus();
  });
});

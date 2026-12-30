import { act, renderHook } from '@testing-library/react';
import { goTo, history, tell } from '@/test-utils/address';
import { useExploreFilters } from './useExploreFilters';

vi.mock('next/navigation', async () => (await import('@/test-utils/address')).navigation);
vi.mock('@/lib/utils/replaceQuery', async () => (await import('@/test-utils/address')).history);

const COUNTRIES = [
  { id: 'c-gb', label: 'United Kingdom', code: 'GB' },
  { id: 'c-ca', label: 'Canada', code: 'CA' },
];
const catalog = { status: 'ready' as 'ready' | 'loading' | 'error' };
const asked = vi.fn();
vi.mock('@/lib/api/data/catalog', () => ({
  useCountries: (enabled: boolean) => {
    asked(enabled);
    return {
      countries: enabled && catalog.status === 'ready' ? COUNTRIES : [],
      status: catalog.status,
      retry: vi.fn(),
    };
  },
}));

const open = (url: string, online = true) => {
  goTo(url);
  return renderHook(() => useExploreFilters(online));
};
const address = () => window.location.pathname + window.location.search;
const wait = (ms = 300) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  catalog.status = 'ready';
  asked.mockClear();
  history.replaceQuery.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('useExploreFilters: opened from a link', () => {
  it('starts from the search and the country, at once, leaving the address alone', () => {
    const { result } = open('/explore?q=oxford&country=GB&utm_source=home');
    expect(result.current).toMatchObject({
      input: 'oxford',
      q: 'oxford',
      country: { code: 'GB', name: 'United Kingdom' },
      hasFilters: true,
      checkingCountry: false,
      source: 'link',
    });
    wait();
    expect(history.replaceQuery).not.toHaveBeenCalled();
  });

  it('empty values are not set: a form sent without JavaScript', () => {
    const { result } = open('/explore?q=&country=');
    expect(result.current).toMatchObject({ q: '', country: null, hasFilters: false });
    expect(asked).not.toHaveBeenCalledWith(true);
  });

  it('a lower-case code is read; an unknown one leaves the address and keeps the rest', () => {
    expect(open('/explore?country=gb').result.current.country?.code).toBe('GB');
    const { result } = open('/explore?q=oxford&country=ZZ&utm_source=home');
    expect(result.current).toMatchObject({ q: 'oxford', country: null, checkingCountry: false });
    expect(address()).toBe('/explore?q=oxford&utm_source=home');
  });

  it('waits while the country is checked; a catalog that fails or is offline never holds the list', () => {
    catalog.status = 'loading';
    expect(open('/explore?country=GB').result.current.checkingCountry).toBe(true);
    expect(open('/explore?country=GB', false).result.current.checkingCountry).toBe(false);
    catalog.status = 'error';
    const { result } = open('/explore?country=GB');
    expect(result.current).toMatchObject({ checkingCountry: false, country: null });
    // Not known to be wrong, so a refresh can still use it.
    expect(address()).toBe('/explore?country=GB');
  });
});

describe('useExploreFilters: the address follows', () => {
  it('a typed search lands once typing pauses, then leaves when cleared', () => {
    const { result } = open('/explore?utm_source=home');
    act(() => result.current.setInput('ox'));
    wait(200);
    act(() => result.current.setInput('oxford '));
    wait(200);
    expect(address()).toBe('/explore?utm_source=home');
    wait(100);
    expect(address()).toBe('/explore?utm_source=home&q=oxford');
    expect(result.current).toMatchObject({ input: 'oxford ', source: 'typed' });
    act(() => result.current.clearSearch());
    expect(address()).toBe('/explore?utm_source=home');
  });

  it('removing the country keeps the search; clear all drops both and the topics', () => {
    const { result } = open('/explore?q=oxford&country=GB&utm_source=home');
    act(() => result.current.clearCountry());
    expect(address()).toBe('/explore?q=oxford&utm_source=home');
    expect(result.current).toMatchObject({ country: null, source: 'typed' });

    act(() => goTo('/explore?q=oxford&country=GB&utm_source=home'));
    act(() => result.current.toggleOffering('cv'));
    act(() => result.current.clearAll());
    expect(address()).toBe('/explore?utm_source=home');
    expect(result.current).toMatchObject({ input: '', offerings: [], hasFilters: false });
  });

  it('Back, or Explore in the nav, moves the search with the address', () => {
    const { result } = open('/explore?q=oxford&country=GB');
    act(() => goTo('/explore?q=leeds&country=CA'));
    expect(result.current).toMatchObject({
      input: 'leeds',
      q: 'leeds',
      country: { code: 'CA' },
      source: 'link',
    });
    act(() => goTo('/explore'));
    expect(result.current).toMatchObject({ input: '', q: '', hasFilters: false });
  });

  it('a link clicked while typing gets the search first, and no write after it', () => {
    const { result } = open('/explore');
    const link = document.body.appendChild(document.createElement('a'));
    link.href = '#mentor';
    act(() => result.current.setInput('oxford'));
    let atClick = '';
    link.addEventListener('click', (e) => {
      e.preventDefault();
      atClick = address();
    });
    act(() => link.click());
    expect(atClick).toBe('/explore?q=oxford');
    wait();
    expect(result.current.q).toBe('oxford');
    expect(history.replaceQuery).toHaveBeenCalledTimes(1);
    link.remove();
  });

  it('an older write arriving late never undoes a newer search', () => {
    const { result } = open('/explore');
    history.replaceQuery.mockImplementation((url) => window.history.replaceState(null, '', url));
    const search = (q: string) =>
      act(() => {
        result.current.setInput(q);
        result.current.setQ(q);
      });
    search('oxford');
    search('oxford brookes');
    act(() => tell('?q=oxford'));
    expect(result.current).toMatchObject({ input: 'oxford brookes', q: 'oxford brookes' });
    act(() => tell('?q=oxford+brookes'));
    wait();
    expect(result.current).toMatchObject({ input: 'oxford brookes', q: 'oxford brookes' });
    expect(address()).toBe('/explore?q=oxford+brookes');
    history.replaceQuery.mockImplementation(goTo);
  });
});

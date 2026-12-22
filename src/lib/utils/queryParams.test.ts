import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({ replaceQuery: vi.fn(), pushQuery: vi.fn() }));
vi.mock('./replaceQuery', () => nav);

const { dropParams, patchQuery, queryHref } = await import('./queryParams');

beforeEach(() => {
  window.history.replaceState(null, '', '/x?utm_source=mail&tab=history#top');
});
afterEach(() => {
  nav.replaceQuery.mockReset();
  nav.pushQuery.mockReset();
});

describe('queryHref', () => {
  it('sets and drops keys, keeps the rest', () => {
    const params = new URLSearchParams('utm_source=mail&tab=history');
    expect(queryHref('/bookings', params, { tab: 'pending', booking: 'b1' })).toBe(
      '/bookings?utm_source=mail&tab=pending&booking=b1',
    );
    expect(queryHref('/bookings', params, { tab: null })).toBe('/bookings?utm_source=mail');
  });

  it('nothing left: the bare path, no "?"', () => {
    expect(queryHref('/home', 'invite=open', { invite: null })).toBe('/home');
  });
});

describe('patchQuery', () => {
  it('replaces by default, pushes when asked', () => {
    patchQuery('/messages', 'mockViewer=mentee', { with: 'p1' });
    expect(nav.replaceQuery).toHaveBeenCalledWith('/messages?mockViewer=mentee&with=p1');
    patchQuery('/messages', '', { with: 'p2' }, 'push');
    expect(nav.pushQuery).toHaveBeenCalledWith('/messages?with=p2');
  });
});

describe('dropParams', () => {
  it('drops one-shot keys from the live address, keeping the rest and the hash', () => {
    expect(dropParams('tab', 'error')).toBe(true);
    expect(nav.replaceQuery).toHaveBeenCalledWith('/x?utm_source=mail#top');
  });

  it('none of them there: the address is left alone', () => {
    expect(dropParams('error', 'auth')).toBe(false);
    expect(nav.replaceQuery).not.toHaveBeenCalled();
  });
});

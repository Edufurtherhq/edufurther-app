import { QueryClient } from '@tanstack/react-query';
import { keys } from './keys';
import { refreshBookability } from './sessionTypesCache';

describe('refreshBookability', () => {
  it('invalidates exactly the own lists, the mentor reads and the booking modal', async () => {
    const qc = new QueryClient();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    await refreshBookability(qc);
    expect(spy.mock.calls.map(([f]) => f?.queryKey)).toEqual([
      keys.sessionTypes.all,
      keys.mentors.all,
      keys.booking.all,
    ]);
    expect(keys.booking.all).toEqual(['booking']);
  });

  it('resolves once every refetch it started has settled', async () => {
    const qc = new QueryClient();
    let done = false;
    const pending: (() => void)[] = [];
    vi.spyOn(qc, 'invalidateQueries').mockImplementation(
      () => new Promise<void>((r) => pending.push(r)),
    );
    const p = refreshBookability(qc).then(() => (done = true));
    await Promise.resolve();
    expect(done).toBe(false);
    pending.slice(0, 2).forEach((r) => r());
    await Promise.resolve();
    expect(done).toBe(false);
    pending[2]!();
    await p;
    expect(done).toBe(true);
  });
});

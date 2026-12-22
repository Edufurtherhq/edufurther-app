import { ApiError } from '@/lib/api/data/errors';
import { isProblem, problemSlug } from './problem';

describe('isProblem', () => {
  it('matches the bare path and the full URL', () => {
    expect(isProblem('/problems/insufficient-credit', 'insufficient-credit')).toBe(true);
    expect(
      isProblem('https://api.edufurther.com/problems/insufficient-credit', 'insufficient-credit'),
    ).toBe(true);
  });

  it('reads an ApiError, a parsed body or the type itself', () => {
    expect(isProblem(new ApiError(409, 'x', '/problems/not-daily'), 'not-daily')).toBe(true);
    expect(isProblem({ type: 'https://x.test/problems/not-daily' }, 'not-daily')).toBe(true);
  });

  it('takes a /problems/ constant as well as a slug', () => {
    expect(isProblem('https://x.test/problems/email-not-found', '/problems/email-not-found')).toBe(
      true,
    );
  });

  it('never matches another slug, or one that only ends the same', () => {
    expect(isProblem('/problems/booking-overlap', 'booking-limit-reached')).toBe(false);
    expect(isProblem('/problems/other-booking-overlap', 'booking-overlap')).toBe(false);
    expect(isProblem('/problems/booking-overlap/extra', 'booking-overlap')).toBe(false);
  });

  it('is false for anything that is not a problem', () => {
    expect(isProblem(undefined, 'conflict')).toBe(false);
    expect(isProblem(null, 'conflict')).toBe(false);
    expect(isProblem({}, 'conflict')).toBe(false);
    expect(isProblem({ type: 409 }, 'conflict')).toBe(false);
    expect(isProblem(new ApiError(409), 'conflict')).toBe(false);
    expect(isProblem(new Error('conflict'), 'conflict')).toBe(false);
    expect(isProblem('conflict', 'conflict')).toBe(false);
  });
});

describe('problemSlug', () => {
  it('is the last segment of a bare path or a full URL', () => {
    expect(problemSlug('/problems/insufficient-credit')).toBe('insufficient-credit');
    expect(problemSlug({ type: 'https://api.edufurther.com/problems/not-daily' })).toBe(
      'not-daily',
    );
    expect(problemSlug(new ApiError(409, 'x', '/problems/booking-overlap/'))).toBe(
      'booking-overlap',
    );
  });

  it('is undefined with no string type', () => {
    expect(problemSlug(undefined)).toBeUndefined();
    expect(problemSlug(null)).toBeUndefined();
    expect(problemSlug({ type: 7 })).toBeUndefined();
    expect(problemSlug(new ApiError(500))).toBeUndefined();
    expect(problemSlug('')).toBeUndefined();
  });
});

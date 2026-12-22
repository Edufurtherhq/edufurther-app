import { scrollBehavior } from './scrollBehavior';
import { stubMedia } from '@/test-utils/media';

const motion = (reduce: boolean) => {
  stubMedia((query) => reduce && query === '(prefers-reduced-motion: reduce)');
};

describe('scrollBehavior', () => {
  it('smooth by default, a jump under prefers-reduced-motion', () => {
    motion(false);
    expect(scrollBehavior()).toBe('smooth');
    motion(true);
    expect(scrollBehavior()).toBe('auto');
  });
});

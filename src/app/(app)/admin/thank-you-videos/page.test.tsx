export {};

const h = vi.hoisted(() => ({ live: false }));
const notFound = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('@/lib/config/adminThankYou', () => ({
  get ADMIN_THANK_YOU_LIVE() {
    return h.live;
  },
}));
vi.mock('./_components/ThankYouScreen', () => ({ ThankYouScreen: () => null }));

const { default: AdminThankYouPage } = await import('./page');
const { default: AdminThankYouVideoPage } = await import('./[id]/page');

describe('/admin/thank-you-videos behind ADMIN_THANK_YOU_LIVE', () => {
  it('off: not found', () => {
    h.live = false;
    expect(() => AdminThankYouPage()).toThrow('NEXT_NOT_FOUND');
    // The deep link (/admin/thank-you-videos/{id}) too.
    expect(() => AdminThankYouVideoPage()).toThrow('NEXT_NOT_FOUND');
  });
  it('on: the screen', () => {
    h.live = true;
    expect(() => AdminThankYouPage()).not.toThrow();
    expect(() => AdminThankYouVideoPage()).not.toThrow();
    expect(notFound).not.toHaveBeenCalled();
  });
});

import { wrapFileName } from './fileName';

describe('wrapFileName', () => {
  it('plain letters, digits and dashes; accents folded; never empty', () => {
    expect(wrapFileName(2026, 'Goodness', 'pdf')).toBe('EduFurther-Wrap-2026-Goodness.pdf');
    expect(wrapFileName(2026, 'Adébáyọ̀ Jr.', 'png')).toBe('EduFurther-Wrap-2026-Adebayo-Jr.png');
    expect(wrapFileName(2026, '../../x', 'pdf')).toBe('EduFurther-Wrap-2026-x.pdf');
    expect(wrapFileName(2026, '李', 'png')).toBe('EduFurther-Wrap-2026-Mentor.png');
  });

  it("a page's PNG carries its scene key", () => {
    expect(wrapFileName(2026, 'Goodness', 'png', 'member_since')).toBe(
      'EduFurther-Wrap-2026-Goodness-member-since.png',
    );
    expect(wrapFileName(2026, 'Goodness', 'png', '')).toBe('EduFurther-Wrap-2026-Goodness.png');
  });
});

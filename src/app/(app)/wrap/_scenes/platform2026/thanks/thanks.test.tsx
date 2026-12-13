import { render, screen } from '@testing-library/react';
import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { mockCtl } from '../../2026/sceneTestKit';
import { resolvePlatformScenes } from '../../index';
import { PLATFORM_2026 } from '../registry';
import { ThanksScene } from './ThanksScene';
import { faceRows, faceSlot, reducedTime, selectThanks, thanksFrame } from './thanksFrame';

const FACES = [
  { firstName: 'Amina', avatarUrl: '/a.jpg' },
  { firstName: 'Zainab', avatarUrl: null },
  { firstName: 'Kwame', avatarUrl: '/k.jpg' },
];

describe('thank-you scene', () => {
  it('thanks at most sixteen mentors, in the server’s order', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'member');
    const v = selectThanks(w);
    expect(w.mentors.length).toBeGreaterThan(16);
    expect(v.faces).toHaveLength(16);
    expect(v.faces[0]).toEqual({
      firstName: w.mentors[0]!.firstName,
      avatarUrl: w.mentors[0]!.avatarUrl,
    });
  });

  it('skips the scene with no mentor', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    const keys = () => resolvePlatformScenes(PLATFORM_2026, w).map((s) => s.key);
    expect(keys()).toContain('thanks');
    w.mentors = [];
    expect(keys()).not.toContain('thanks');
  });

  it('places the faces on the design’s grid, odd columns lower, colours shifted by row', () => {
    expect(faceSlot(0)).toEqual({ left: 10, top: 328, ground: 'blue' });
    expect(faceSlot(1)).toEqual({ left: 142, top: 364, ground: 'mintBright' });
    expect(faceSlot(4)).toEqual({ left: 10, top: 456, ground: 'blueDeep' });
    expect(faceSlot(15)).toEqual({ left: 406, top: 748, ground: 'blue' });
  });

  it('counts the rows of faces, four to a row (Wide centres them by it)', () => {
    expect([1, 4, 5, 16].map(faceRows)).toEqual([1, 1, 2, 4]);
  });

  it('pops the faces in, then swaps the first line for the thank-you', () => {
    const start = thanksFrame(0, 3);
    expect(start.faces.every((f) => f.opacity === 0)).toBe(true);
    const mid = thanksFrame(3 / 8.2, 3);
    expect(mid.firstOpacity).toBe(1);
    expect(mid.thanksOpacity).toBe(0);
    expect(mid.faces.every((f) => f.opacity === 1 && f.nameOpacity === 1)).toBe(true);
    const end = thanksFrame(1, 3);
    expect(end).toMatchObject({ firstOpacity: 0, thanksOpacity: 1, thanksY: 0 });
  });

  it('reduced motion: faces still, the two lines one after the other', () => {
    const first = thanksFrame(reducedTime(0), 3, true);
    expect(first).toMatchObject({ firstOpacity: 1, thanksOpacity: 0 });
    expect(first.faces).toEqual(
      Array.from({ length: 3 }, () => ({ opacity: 1, scale: 1, y: 0, nameOpacity: 1 })),
    );
    expect(thanksFrame(reducedTime(0.6), 3, true)).toMatchObject({
      firstOpacity: 0,
      thanksOpacity: 1,
    });
  });

  it('reads as one heading naming them; a photo or the initial, never a label', () => {
    const { container } = render(
      <ThanksScene t={1} reduced dwell={1} view={{ faces: FACES }} ctl={mockCtl()} />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'The heart of EduFurther. To all of our mentors, Amina, Zainab and Kwame: we say thank you.',
    );
    expect(container.querySelectorAll('img')).toHaveLength(2);
    container.querySelectorAll('img').forEach((img) => expect(img).toHaveAttribute('alt', ''));
    expect(screen.getByText('Z')).toBeInTheDocument();
    expect(screen.getByText('Kwame')).toBeInTheDocument();
  });
});

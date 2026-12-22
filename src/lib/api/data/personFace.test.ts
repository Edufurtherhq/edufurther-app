import { coverFor } from '@/lib/utils/cover';
import { DELETED_NAME } from '@/lib/copy/bookings';
import { toPersonFace, type WirePersonFace } from './personFace';

const wire = (over: Partial<WirePersonFace> = {}): WirePersonFace => ({
  id: 'p1',
  deleted: false,
  first_name: ' Amara ',
  last_name: 'Okafor',
  avatar_url: 'https://img.test/a.webp',
  avatar_focus: { x: 1.4, y: 0.25 },
  cover_color: 'mint',
  ...over,
});

describe('toPersonFace', () => {
  it('a live person: trimmed name, first name, initials, photo and chosen cover', () => {
    expect(toPersonFace(wire())).toEqual({
      id: 'p1',
      name: 'Amara Okafor',
      firstName: 'Amara',
      initials: 'AO',
      avatarUrl: 'https://img.test/a.webp',
      avatarFocus: { x: 1, y: 0.25 },
      cover: 'mint',
    });
  });

  it('a deleted person: named "Deleted user", nothing that identifies them, the id colour', () => {
    expect(toPersonFace(wire({ deleted: true }))).toEqual({
      id: 'p1',
      name: DELETED_NAME,
      firstName: DELETED_NAME,
      initials: '',
      avatarUrl: null,
      avatarFocus: null,
      cover: coverFor('p1'),
    });
  });

  it('a live person with only a surname keeps it as both names', () => {
    const f = toPersonFace(wire({ first_name: null }));
    expect(f).toMatchObject({ name: 'Okafor', firstName: 'Okafor', initials: 'O' });
  });

  it('a live person with no name at all reads as "Deleted user", never a blank', () => {
    const f = toPersonFace(wire({ first_name: '  ', last_name: null }));
    expect(f).toMatchObject({ name: DELETED_NAME, firstName: DELETED_NAME, initials: '' });
    expect(f.avatarUrl).toBe('https://img.test/a.webp');
  });

  it('no chosen cover: the id gives one', () => {
    expect(toPersonFace(wire({ cover_color: null })).cover).toBe(coverFor('p1'));
  });
});

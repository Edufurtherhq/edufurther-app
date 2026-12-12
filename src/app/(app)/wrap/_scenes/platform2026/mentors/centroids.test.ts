import { CENTROIDS } from './centroids';

describe('country centroids', () => {
  const rows = Object.entries(CENTROIDS);

  it('covers every ISO 3166-1 alpha-2 country', () => {
    expect(rows).toHaveLength(249);
    // A sample across the regions the wrap's mentors live in.
    for (const code of [
      'NG',
      'GH',
      'KE',
      'ZA',
      'GB',
      'US',
      'CA',
      'DE',
      'TR',
      'MY',
      'NZ',
      'AU',
      'IN',
    ])
      expect(CENTROIDS).toHaveProperty(code);
  });

  it.each(rows)(
    '%s is two capital letters, with its latitude and longitude in range',
    (code, [lat, lng]) => {
      expect(code).toMatch(/^[A-Z]{2}$/);
      expect(lat).toBeGreaterThanOrEqual(-90);
      expect(lat).toBeLessThanOrEqual(90);
      expect(lng).toBeGreaterThanOrEqual(-180);
      expect(lng).toBeLessThanOrEqual(180);
      // Rounded to one decimal.
      expect(Math.round(lat * 10) / 10).toBe(lat);
      expect(Math.round(lng * 10) / 10).toBe(lng);
    },
  );
});

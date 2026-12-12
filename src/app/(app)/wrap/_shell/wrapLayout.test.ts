import {
  WIDE_MIN_W,
  WRAP_LAYOUT,
  canOverrideLayout,
  decideLayout,
  isProductionBuild,
  layoutSetting,
  parseLayoutParam,
  showLayoutToggle,
} from './wrapLayout';

describe('decideLayout', () => {
  it('auto: wide from 1024 when the window is wider than tall', () => {
    expect(decideLayout('auto', 1440, 900)).toBe('wide');
    expect(decideLayout('auto', 1194, 834)).toBe('wide');
    expect(decideLayout('auto', WIDE_MIN_W, 768)).toBe('wide');
  });

  it('auto: the card under 1024, and on a portrait screen of any width', () => {
    expect(decideLayout('auto', WIDE_MIN_W - 1, 600)).toBe('card');
    expect(decideLayout('auto', 390, 844)).toBe('card');
    expect(decideLayout('auto', 1024, 1366)).toBe('card');
    expect(decideLayout('auto', 1100, 1100)).toBe('card');
  });

  it('card and wide hold at every width', () => {
    expect(decideLayout('card', 1440, 900)).toBe('card');
    expect(decideLayout('wide', 390, 844)).toBe('wide');
  });
});

describe('the ?wrapLayout= override', () => {
  it('reads card, wide and auto, and nothing else', () => {
    expect(parseLayoutParam('card')).toBe('card');
    expect(parseLayoutParam('wide')).toBe('wide');
    expect(parseLayoutParam('auto')).toBe('auto');
    expect(parseLayoutParam('WIDE')).toBeNull();
    expect(parseLayoutParam('')).toBeNull();
    expect(parseLayoutParam(null)).toBeNull();
  });

  it('wins where it may override; else the team setting', () => {
    expect(WRAP_LAYOUT).toBe('auto');
    expect(layoutSetting('card', true)).toBe('card');
    expect(layoutSetting('wide', true)).toBe('wide');
    expect(layoutSetting('nonsense', true)).toBe(WRAP_LAYOUT);
    expect(layoutSetting(null, true)).toBe(WRAP_LAYOUT);
  });

  it('is ignored in production: always auto', () => {
    expect(layoutSetting('card', false)).toBe('auto');
    expect(layoutSetting('wide', false)).toBe('auto');
  });

  it('works outside production, and for an admin previewing in production', () => {
    expect(canOverrideLayout(false, false)).toBe(true);
    expect(canOverrideLayout(true, true)).toBe(true);
    expect(canOverrideLayout(true, false)).toBe(false);
  });

  it('production is a production build on the production deployment only', () => {
    expect(isProductionBuild('production', 'production')).toBe(true);
    // Unset reads as production (appEnv): the strict side.
    expect(isProductionBuild('production', undefined)).toBe(true);
    expect(isProductionBuild('production', 'staging')).toBe(false);
    expect(isProductionBuild('production', 'development')).toBe(false);
    expect(isProductionBuild('development', 'production')).toBe(false);
    expect(isProductionBuild('test', undefined)).toBe(false);
  });
});

describe('showLayoutToggle', () => {
  it('shows where the override works, on a wide window', () => {
    expect(showLayoutToggle(true, 1440, 900)).toBe(true);
    expect(showLayoutToggle(true, 1194, 834)).toBe(true);
  });

  it('hides below 1024 and on a portrait screen, where Card and Wide look alike', () => {
    expect(showLayoutToggle(true, 390, 844)).toBe(false);
    expect(showLayoutToggle(true, WIDE_MIN_W - 1, 700)).toBe(false);
    expect(showLayoutToggle(true, 1024, 1366)).toBe(false);
  });

  it('hides where the override does not work', () => {
    expect(showLayoutToggle(false, 1440, 900)).toBe(false);
  });
});

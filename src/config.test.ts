import { parseFeatureFlag } from '@/config';

describe('feature configuration', () => {
  it('uses mobile-compatible boolean parsing and defaults', () => {
    expect(parseFeatureFlag(' true ', false)).toBe(true);
    expect(parseFeatureFlag('FALSE', true)).toBe(false);
    expect(parseFeatureFlag(undefined, true)).toBe(true);
    expect(parseFeatureFlag(undefined, false)).toBe(false);
  });
});

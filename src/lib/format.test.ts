import { formatNaira, nairaToKobo } from '@/lib/format';

describe('NGN money formatting', () => {
  it('converts decimal Naira to exact integer kobo', () => {
    expect(nairaToKobo('0.29')).toBe(29);
    expect(nairaToKobo('1000')).toBe(100000);
    expect(nairaToKobo('1.005')).toBeNull();
    expect(formatNaira(34820000)).toBe('₦348,200.00');
  });

  it('rejects amounts that cannot be represented as safe integer kobo', () => {
    expect(nairaToKobo('999999999999999999999999')).toBeNull();
  });
});

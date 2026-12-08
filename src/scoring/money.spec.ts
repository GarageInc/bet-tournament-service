import { winAmountToPoints } from './money';

describe('winAmountToPoints', () => {
  const fx = { USD: '1', EUR: '1.08', RUB: '0.011', GBP: '1.27' };

  it('awards 1 point per 1 USD', () => {
    expect(winAmountToPoints('10', 'USD', fx)).toBe(10n);
  });

  it('floors fractional USD', () => {
    expect(winAmountToPoints('1.99', 'USD', fx)).toBe(1n);
  });

  it('awards zero for sub-dollar wins', () => {
    expect(winAmountToPoints('0.99', 'USD', fx)).toBe(0n);
    expect(winAmountToPoints('0', 'USD', fx)).toBe(0n);
  });

  it('converts EUR via config rate', () => {
    // 10 EUR * 1.08 = 10.8 → 10 points
    expect(winAmountToPoints('10', 'EUR', fx)).toBe(10n);
  });

  it('floors EUR just below an integer USD', () => {
    // 0.925 * 1.08 = 0.999 → 0
    expect(winAmountToPoints('0.925', 'EUR', fx)).toBe(0n);
  });

  it('converts RUB', () => {
    // 1000 * 0.011 = 11
    expect(winAmountToPoints('1000', 'RUB', fx)).toBe(11n);
  });

  it('accepts high-precision decimal strings', () => {
    expect(winAmountToPoints('1.999999999999999999', 'USD', fx)).toBe(1n);
  });

  it('rejects unknown currency', () => {
    expect(() => winAmountToPoints('1', 'BTC', fx)).toThrow(/Unknown currency/);
  });

  it('rejects negative win', () => {
    expect(() => winAmountToPoints('-1', 'USD', fx)).toThrow();
  });

  it('rejects non-positive FX', () => {
    expect(() => winAmountToPoints('1', 'USD', { USD: '0' })).toThrow(/Invalid FX/);
  });
});

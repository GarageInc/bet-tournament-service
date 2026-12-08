import Decimal from 'decimal.js';

Decimal.set({ precision: 40, rounding: Decimal.ROUND_DOWN });

export type FxTable = Record<string, string>;

/**
 * Tournament points: 1 point per 1 USD of winAmount after FX.
 * Uses floor (ROUND_DOWN) so fractional USD never invents a full point.
 */
export function winAmountToPoints(
  winAmount: string | number | Decimal,
  currency: string,
  fxToUsd: FxTable,
): bigint {
  const code = currency.toUpperCase();
  const rateRaw = fxToUsd[code];
  if (rateRaw === undefined) {
    throw new Error(`Unknown currency: ${currency}`);
  }
  const win = new Decimal(winAmount);
  if (win.isNeg()) {
    throw new Error('winAmount must be >= 0');
  }
  const rate = new Decimal(rateRaw);
  if (!rate.isFinite() || rate.lte(0)) {
    throw new Error(`Invalid FX rate for ${code}`);
  }
  const usd = win.mul(rate);
  // Integer points only — never float.
  return BigInt(usd.toFixed(0, Decimal.ROUND_DOWN));
}

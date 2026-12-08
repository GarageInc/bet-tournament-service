import { betSettledSchema } from './events';

describe('betSettledSchema', () => {
  const base = {
    betId: '00000000-0000-4000-8000-000000000001',
    playerId: '00000000-0000-4000-8000-000000000002',
    currency: 'USD',
    stake: '10',
    winAmount: '25.5',
    settledAt: '2026-03-08T12:00:00.000Z',
  };

  it('accepts decimal strings', () => {
    expect(betSettledSchema.parse(base).winAmount).toBe('25.5');
  });

  it('rejects JSON numbers for winAmount (float hazard)', () => {
    expect(() =>
      betSettledSchema.parse({ ...base, winAmount: 25.5 }),
    ).toThrow();
  });

  it('rejects JSON numbers for stake', () => {
    expect(() => betSettledSchema.parse({ ...base, stake: 10 })).toThrow();
  });
});

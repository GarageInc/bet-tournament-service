import { BetStatus } from '@prisma/client';
import {
  decideRollback,
  decideSettle,
  shouldMarkProcessed,
} from './ledger-decision';

describe('ledger-decision', () => {
  describe('decideSettle', () => {
    it('awards when ledger is empty', () => {
      expect(decideSettle(null, 10n)).toEqual({ kind: 'award', points: 10n });
    });

    it('duplicates settled bets', () => {
      expect(
        decideSettle(
          {
            status: BetStatus.SETTLED,
            pointsAwarded: 10n,
            playerId: 'p',
          },
          10n,
        ),
      ).toEqual({ kind: 'duplicate' });
    });

    it('ignores settle after rollback', () => {
      expect(
        decideSettle(
          {
            status: BetStatus.ROLLED_BACK,
            pointsAwarded: 0n,
            playerId: 'p',
          },
          10n,
        ),
      ).toEqual({ kind: 'ignored', reason: 'bet already rolled back' });
    });
  });

  describe('decideRollback', () => {
    it('creates placeholder when settle has not arrived', () => {
      expect(decideRollback(null, 'player')).toEqual({ kind: 'placeholder' });
    });

    it('ignores rollback-before-settle without playerId', () => {
      expect(decideRollback(null, undefined)).toEqual({
        kind: 'ignored',
        reason: 'rollback before settle without playerId',
      });
    });

    it('duplicates rolled-back bets', () => {
      expect(
        decideRollback(
          {
            status: BetStatus.ROLLED_BACK,
            pointsAwarded: 0n,
            playerId: 'p',
          },
          'p',
        ),
      ).toEqual({ kind: 'duplicate' });
    });

    it('reverses settled points', () => {
      expect(
        decideRollback(
          {
            status: BetStatus.SETTLED,
            pointsAwarded: 25n,
            playerId: 'p',
          },
          'p',
        ),
      ).toEqual({ kind: 'reverse', points: 25n, playerId: 'p' });
    });
  });

  describe('shouldMarkProcessed', () => {
    it('marks permanent outcomes', () => {
      expect(shouldMarkProcessed({ kind: 'award', points: 1n })).toBe(true);
      expect(shouldMarkProcessed({ kind: 'duplicate' })).toBe(true);
      expect(
        shouldMarkProcessed({
          kind: 'ignored',
          reason: 'bet already rolled back',
        }),
      ).toBe(true);
    });

    it('does not mark incomplete rollbacks', () => {
      expect(
        shouldMarkProcessed({
          kind: 'ignored',
          reason: 'rollback before settle without playerId',
        }),
      ).toBe(false);
    });
  });
});

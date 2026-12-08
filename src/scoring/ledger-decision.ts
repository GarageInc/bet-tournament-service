import { BetStatus } from '@prisma/client';

export type LedgerSnapshot = {
  status: BetStatus;
  pointsAwarded: bigint;
  playerId: string;
};

export type SettleDecision =
  | { kind: 'award'; points: bigint }
  | { kind: 'duplicate' }
  | { kind: 'ignored'; reason: 'bet already rolled back' };

export type RollbackDecision =
  | { kind: 'reverse'; points: bigint; playerId: string }
  | { kind: 'placeholder' }
  | { kind: 'duplicate' }
  | { kind: 'ignored'; reason: 'rollback before settle without playerId' };

/** Pure settle decision from current ledger row (if any). */
export function decideSettle(
  existing: LedgerSnapshot | null,
  points: bigint,
): SettleDecision {
  if (!existing) {
    return { kind: 'award', points };
  }
  if (existing.status === BetStatus.SETTLED) {
    return { kind: 'duplicate' };
  }
  return { kind: 'ignored', reason: 'bet already rolled back' };
}

/** Pure rollback decision from current ledger row (if any). */
export function decideRollback(
  existing: LedgerSnapshot | null,
  playerId: string | undefined,
): RollbackDecision {
  if (!existing) {
    if (!playerId) {
      return {
        kind: 'ignored',
        reason: 'rollback before settle without playerId',
      };
    }
    return { kind: 'placeholder' };
  }
  if (existing.status === BetStatus.ROLLED_BACK) {
    return { kind: 'duplicate' };
  }
  return {
    kind: 'reverse',
    points: existing.pointsAwarded,
    playerId: existing.playerId,
  };
}

/**
 * Whether the consumer may record message idempotency and ack.
 * Incomplete rollbacks must not be marked — they go to DLQ for ops.
 */
export function shouldMarkProcessed(
  decision: SettleDecision | RollbackDecision,
): boolean {
  return !(
    decision.kind === 'ignored' &&
    decision.reason === 'rollback before settle without playerId'
  );
}

import { z } from 'zod';

/** Decimal amounts as strings only — JSON numbers lose precision before Decimal. */
const decimalString = z
  .string()
  .min(1)
  .regex(/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/, 'must be a decimal string');

export const betSettledSchema = z.object({
  betId: z.string().uuid(),
  playerId: z.string().uuid(),
  currency: z.string().min(1).max(16),
  stake: decimalString,
  winAmount: decimalString,
  settledAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
});

export type BetSettledEvent = z.infer<typeof betSettledSchema>;

/** Rollback carries enough identity to reverse; full settle payload optional. */
export const betRollbackSchema = z.object({
  betId: z.string().uuid(),
  playerId: z.string().uuid().optional(),
  currency: z.string().min(1).max(16).optional(),
  stake: decimalString.optional(),
  winAmount: decimalString.optional(),
  settledAt: z.string().optional(),
});

export type BetRollbackEvent = z.infer<typeof betRollbackSchema>;

export const ROUTING_SETTLED = 'bet.settled';
export const ROUTING_ROLLBACK = 'bet.rollback';

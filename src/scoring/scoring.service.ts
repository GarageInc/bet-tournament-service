import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BetStatus, Prisma } from '@prisma/client';
import { AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';
import { BetRollbackEvent, BetSettledEvent } from './events';
import { winAmountToPoints } from './money';

export type ApplyResult =
  | { outcome: 'applied'; pointsDelta: bigint }
  | { outcome: 'duplicate' }
  | { outcome: 'ignored'; reason: string };

@Injectable()
export class ScoringService {
  private readonly logger = new Logger(ScoringService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async applySettled(event: BetSettledEvent): Promise<ApplyResult> {
    const fx = this.config.get('fxToUsd', { infer: true });
    const points = winAmountToPoints(event.winAmount, event.currency, fx);
    const settledAt = new Date(event.settledAt);

    return this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.betLedger.findUnique({
          where: { betId: event.betId },
        });

        if (existing) {
          if (existing.status === BetStatus.SETTLED) {
            return { outcome: 'duplicate' as const };
          }
          // Already rolled back before settle (or settle after rollback): do not award.
          return {
            outcome: 'ignored' as const,
            reason: 'bet already rolled back',
          };
        }

        await tx.betLedger.create({
          data: {
            betId: event.betId,
            playerId: event.playerId,
            currency: event.currency.toUpperCase(),
            stake: new Prisma.Decimal(String(event.stake)),
            winAmount: new Prisma.Decimal(String(event.winAmount)),
            pointsAwarded: points,
            status: BetStatus.SETTLED,
            settledAt,
          },
        });

        if (points > 0n) {
          await tx.playerScore.upsert({
            where: { playerId: event.playerId },
            create: { playerId: event.playerId, points },
            update: { points: { increment: points } },
          });
        } else {
          // Ensure player row exists for leaderboard lookups even at 0 from this bet.
          await tx.playerScore.upsert({
            where: { playerId: event.playerId },
            create: { playerId: event.playerId, points: 0n },
            update: {},
          });
        }

        return { outcome: 'applied' as const, pointsDelta: points };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 10000,
      },
    );
  }

  async applyRollback(event: BetRollbackEvent): Promise<ApplyResult> {
    return this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.betLedger.findUnique({
          where: { betId: event.betId },
        });

        if (!existing) {
          // Rollback arrived before settle — record a rolled-back placeholder
          // so a later settle cannot award points (no data inventing: 0 points).
          if (!event.playerId) {
            return {
              outcome: 'ignored' as const,
              reason: 'rollback before settle without playerId',
            };
          }
          await tx.betLedger.create({
            data: {
              betId: event.betId,
              playerId: event.playerId,
              currency: (event.currency ?? 'USD').toUpperCase(),
              stake: new Prisma.Decimal(String(event.stake ?? 0)),
              winAmount: new Prisma.Decimal(String(event.winAmount ?? 0)),
              pointsAwarded: 0n,
              status: BetStatus.ROLLED_BACK,
              settledAt: event.settledAt
                ? new Date(event.settledAt)
                : new Date(),
            },
          });
          await tx.playerScore.upsert({
            where: { playerId: event.playerId },
            create: { playerId: event.playerId, points: 0n },
            update: {},
          });
          return { outcome: 'applied' as const, pointsDelta: 0n };
        }

        if (existing.status === BetStatus.ROLLED_BACK) {
          return { outcome: 'duplicate' as const };
        }

        const points = existing.pointsAwarded;
        await tx.betLedger.update({
          where: { betId: event.betId },
          data: {
            status: BetStatus.ROLLED_BACK,
            pointsAwarded: 0n,
          },
        });

        if (points > 0n) {
          await tx.playerScore.update({
            where: { playerId: existing.playerId },
            data: { points: { decrement: points } },
          });
          // Clamp at 0 if something went wrong historically (should not happen).
          await tx.$executeRaw`
            UPDATE player_scores
            SET points = 0
            WHERE player_id = ${existing.playerId}::uuid AND points < 0
          `;
        }

        return { outcome: 'applied' as const, pointsDelta: -points };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 10000,
      },
    );
  }
}

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BetStatus, Prisma } from '@prisma/client';
import { withWriteRetry } from '../common/retry';
import { AppConfig } from '../config/configuration';
import { LeaderboardRankStore } from '../leaderboard/leaderboard-rank.store';
import { MetricsService } from '../metrics/metrics.service';
import { PrismaService } from '../prisma/prisma.service';
import { BetRollbackEvent, BetSettledEvent } from './events';
import {
  decideRollback,
  decideSettle,
  LedgerSnapshot,
} from './ledger-decision';
import { winAmountToPoints } from './money';

export type ApplyResult =
  | { outcome: 'applied'; pointsDelta: bigint; playerId: string }
  | { outcome: 'duplicate' }
  | { outcome: 'ignored'; reason: string };

export type ApplyOptions = {
  messageId?: string;
  routingKey?: string;
};

@Injectable()
export class ScoringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<AppConfig, true>,
    private readonly ranks: LeaderboardRankStore,
    private readonly metrics: MetricsService,
  ) {}

  async applySettled(
    event: BetSettledEvent,
    options: ApplyOptions = {},
  ): Promise<ApplyResult> {
    const fx = this.config.get('fxToUsd', { infer: true });
    const points = winAmountToPoints(event.winAmount, event.currency, fx);
    const settledAt = new Date(event.settledAt);

    const result = await this.withDbRetry(() =>
      this.prisma.$transaction(
        async (tx) => {
          if (await this.alreadyProcessed(tx, options.messageId)) {
            return { outcome: 'duplicate' as const };
          }

          const existing = await this.loadLedger(tx, event.betId);
          const decision = decideSettle(existing, points);

          if (decision.kind === 'duplicate') {
            await this.markProcessed(tx, options);
            return { outcome: 'duplicate' as const };
          }
          if (decision.kind === 'ignored') {
            await this.markProcessed(tx, options);
            return { outcome: 'ignored' as const, reason: decision.reason };
          }

          await tx.betLedger.create({
            data: {
              betId: event.betId,
              playerId: event.playerId,
              currency: event.currency.toUpperCase(),
              stake: new Prisma.Decimal(event.stake),
              winAmount: new Prisma.Decimal(event.winAmount),
              pointsAwarded: decision.points,
              status: BetStatus.SETTLED,
              settledAt,
            },
          });

          if (decision.points > 0n) {
            await tx.playerScore.upsert({
              where: { playerId: event.playerId },
              create: { playerId: event.playerId, points: decision.points },
              update: { points: { increment: decision.points } },
            });
          }

          await this.markProcessed(tx, options);
          return {
            outcome: 'applied' as const,
            pointsDelta: decision.points,
            playerId: event.playerId,
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 5_000,
          timeout: 10_000,
        },
      ),
    );

    await this.syncRankProjection(result);
    this.recordSettleMetrics(result);
    return result;
  }

  async applyRollback(
    event: BetRollbackEvent,
    options: ApplyOptions = {},
  ): Promise<ApplyResult> {
    const result = await this.withDbRetry(() =>
      this.prisma.$transaction(
        async (tx) => {
          if (await this.alreadyProcessed(tx, options.messageId)) {
            return { outcome: 'duplicate' as const };
          }

          const existing = await this.loadLedger(tx, event.betId);
          const decision = decideRollback(existing, event.playerId);

          if (decision.kind === 'ignored') {
            return {
              outcome: 'ignored' as const,
              reason: decision.reason,
            };
          }

          if (decision.kind === 'duplicate') {
            await this.markProcessed(tx, options);
            return { outcome: 'duplicate' as const };
          }

          if (decision.kind === 'placeholder') {
            await tx.betLedger.create({
              data: {
                betId: event.betId,
                playerId: event.playerId!,
                currency: (event.currency ?? 'USD').toUpperCase(),
                stake: new Prisma.Decimal(event.stake ?? '0'),
                winAmount: new Prisma.Decimal(event.winAmount ?? '0'),
                pointsAwarded: 0n,
                status: BetStatus.ROLLED_BACK,
                settledAt: event.settledAt
                  ? new Date(event.settledAt)
                  : new Date(),
              },
            });
            await this.markProcessed(tx, options);
            return {
              outcome: 'applied' as const,
              pointsDelta: 0n,
              playerId: event.playerId!,
            };
          }

          await tx.betLedger.update({
            where: { betId: event.betId },
            data: {
              status: BetStatus.ROLLED_BACK,
              pointsAwarded: 0n,
            },
          });

          if (decision.points > 0n) {
            await tx.playerScore.update({
              where: { playerId: decision.playerId },
              data: { points: { decrement: decision.points } },
            });
            await tx.playerScore.updateMany({
              where: {
                playerId: decision.playerId,
                points: { lt: 0 },
              },
              data: { points: 0n },
            });
          }

          await this.markProcessed(tx, options);
          return {
            outcome: 'applied' as const,
            pointsDelta: -decision.points,
            playerId: decision.playerId,
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 5_000,
          timeout: 10_000,
        },
      ),
    );

    await this.syncRankProjection(result);
    this.recordRollbackMetrics(result);
    return result;
  }

  private async syncRankProjection(result: ApplyResult): Promise<void> {
    if (result.outcome !== 'applied' || result.pointsDelta === 0n) {
      return;
    }
    await this.ranks.applyDelta(result.playerId, result.pointsDelta);
  }

  private recordSettleMetrics(result: ApplyResult): void {
    if (result.outcome === 'applied') this.metrics.inc('settleApplied');
    else if (result.outcome === 'duplicate') this.metrics.inc('settleDuplicate');
    else this.metrics.inc('settleIgnored');
  }

  private recordRollbackMetrics(result: ApplyResult): void {
    if (result.outcome === 'applied') this.metrics.inc('rollbackApplied');
    else if (result.outcome === 'duplicate')
      this.metrics.inc('rollbackDuplicate');
    else this.metrics.inc('rollbackIgnored');
  }

  private withDbRetry<T>(run: () => Promise<T>): Promise<T> {
    return withWriteRetry(run, {
      maxAttempts: this.config.get('dbWriteMaxAttempts', { infer: true }),
      baseDelayMs: this.config.get('dbWriteRetryBaseMs', { infer: true }),
      onRetry: () => this.metrics.inc('writeRetries'),
    });
  }

  private async loadLedger(
    tx: Prisma.TransactionClient,
    betId: string,
  ): Promise<LedgerSnapshot | null> {
    return tx.betLedger.findUnique({
      where: { betId },
      select: {
        status: true,
        pointsAwarded: true,
        playerId: true,
      },
    });
  }

  private async alreadyProcessed(
    tx: Prisma.TransactionClient,
    messageId: string | undefined,
  ): Promise<boolean> {
    if (!messageId) {
      return false;
    }
    const row = await tx.processedMessage.findUnique({
      where: { messageId },
      select: { messageId: true },
    });
    return row !== null;
  }

  private async markProcessed(
    tx: Prisma.TransactionClient,
    options: ApplyOptions,
  ): Promise<void> {
    if (!options.messageId || !options.routingKey) {
      return;
    }
    await tx.processedMessage.create({
      data: {
        messageId: options.messageId,
        routingKey: options.routingKey,
      },
    });
  }
}

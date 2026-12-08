import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../config/configuration';
import { MetricsService } from '../metrics/metrics.service';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderboardRankStore } from './leaderboard-rank.store';
import { RedisLeaderboardRankStore } from './redis-leaderboard-rank.store';

/**
 * Periodically compares Postgres score cardinality with Redis and rebuilds
 * the ZSET when they drift (best-effort; Postgres remains authoritative).
 */
@Injectable()
export class RedisReconcilerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisReconcilerService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    private readonly prisma: PrismaService,
    private readonly ranks: LeaderboardRankStore,
    private readonly metrics: MetricsService,
  ) {}

  onModuleInit(): void {
    if (!this.config.get('redisUrl', { infer: true })) {
      return;
    }
    if (!(this.ranks instanceof RedisLeaderboardRankStore)) {
      return;
    }
    const intervalMs = this.config.get('redisReconcileIntervalMs', {
      infer: true,
    });
    this.timer = setInterval(() => {
      void this.reconcile();
    }, intervalMs);
    this.timer.unref?.();
    this.logger.log(`Redis reconciler every ${intervalMs}ms`);
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
  async reconcile(): Promise<void> {
    if (!(this.ranks instanceof RedisLeaderboardRankStore)) {
      return;
    }
    try {
      const pgCount = await this.prisma.playerScore.count({
        where: { points: { gt: 0 } },
      });
      const redisCount = await this.ranks.cardinality();
      if (redisCount === null) {
        return;
      }
      if (pgCount !== redisCount) {
        this.metrics.inc('redisDriftDetected');
        this.logger.warn(
          `Redis drift pg=${pgCount} redis=${redisCount}; rebuilding`,
        );
        const rows = await this.prisma.playerScore.findMany({
          select: { playerId: true, points: true },
        });
        await this.ranks.rebuild?.(rows);
        this.metrics.inc('redisRebuilds');
      }
    } catch (err) {
      this.logger.warn(`Redis reconcile failed: ${String(err)}`);
    }
  }
}

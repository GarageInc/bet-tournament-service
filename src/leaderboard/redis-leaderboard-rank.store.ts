import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderboardRankStore } from './leaderboard-rank.store';
import { LeaderboardEntry, LeaderboardResponse } from './leaderboard.service';
import { PostgresLeaderboardRankStore } from './postgres-leaderboard-rank.store';

/**
 * Redis ZSET projection (score = integer points, member = playerId).
 * Competition rank matches Postgres: points DESC, then playerId ASC.
 */
@Injectable()
export class RedisLeaderboardRankStore
  extends LeaderboardRankStore
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RedisLeaderboardRankStore.name);
  private client: Redis | null = null;

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    private readonly prisma: PrismaService,
    private readonly postgres: PostgresLeaderboardRankStore,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    const url = this.config.get('redisUrl', { infer: true });
    if (!url) {
      return;
    }
    this.client = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: true,
    });
    try {
      await this.client.connect();
      const key = this.config.get('redisLeaderboardKey', { infer: true });
      const exists = await this.client.exists(key);
      if (!exists) {
        await this.rebuildFromPostgres();
      }
      this.logger.log(`Redis leaderboard projection ready (${key})`);
    } catch (err) {
      this.logger.warn(`Redis unavailable, using Postgres rank: ${String(err)}`);
      await this.client?.quit().catch(() => undefined);
      this.client = null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.quit().catch(() => undefined);
    this.client = null;
  }

  async applyDelta(playerId: string, delta: bigint): Promise<void> {
    const client = this.client;
    if (!client || delta === 0n) {
      return;
    }
    const key = this.config.get('redisLeaderboardKey', { infer: true });
    try {
      const next = await client.zincrby(key, Number(delta), playerId);
      if (Number(next) <= 0) {
        await client.zrem(key, playerId);
      }
    } catch (err) {
      this.logger.warn(`Redis applyDelta failed: ${String(err)}`);
    }
  }

  async replaceScore(playerId: string, points: bigint): Promise<void> {
    const client = this.client;
    if (!client) {
      return;
    }
    const key = this.config.get('redisLeaderboardKey', { infer: true });
    try {
      if (points <= 0n) {
        await client.zrem(key, playerId);
      } else {
        await client.zadd(key, Number(points), playerId);
      }
    } catch (err) {
      this.logger.warn(`Redis replaceScore failed: ${String(err)}`);
    }
  }

  async getLeaderboard(
    playerId: string,
    topN: number,
  ): Promise<LeaderboardResponse> {
    const client = this.client;
    if (!client) {
      return this.postgres.getLeaderboard(playerId, topN);
    }
    const key = this.config.get('redisLeaderboardKey', { infer: true });
    try {
      // Over-fetch then apply Postgres tie-break (playerId ASC within score).
      const raw = await client.zrevrange(key, 0, Math.max(topN * 4, 64) - 1, 'WITHSCORES');
      const pairs: Array<{ playerId: string; points: number }> = [];
      for (let i = 0; i < raw.length; i += 2) {
        pairs.push({
          playerId: raw[i],
          points: Math.trunc(Number(raw[i + 1])),
        });
      }
      pairs.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return a.playerId < b.playerId ? -1 : a.playerId > b.playerId ? 1 : 0;
      });
      const top: LeaderboardEntry[] = pairs.slice(0, topN).map((row, i) => ({
        rank: i + 1,
        playerId: row.playerId,
        points: String(row.points),
      }));

      const scoreRaw = await client.zscore(key, playerId);
      if (scoreRaw === null) {
        return { top, me: null };
      }
      const score = Math.trunc(Number(scoreRaw));
      const higher = await client.zcount(key, `(${score}`, '+inf');
      const same = await client.zrangebyscore(key, score, score);
      const aheadSame = same.filter((id) => id < playerId).length;

      return {
        top,
        me: {
          rank: higher + aheadSame + 1,
          playerId,
          points: String(score),
        },
      };
    } catch (err) {
      this.logger.warn(`Redis getLeaderboard failed: ${String(err)}`);
      return this.postgres.getLeaderboard(playerId, topN);
    }
  }

  async rebuild(
    rows: Array<{ playerId: string; points: bigint }>,
  ): Promise<void> {
    const client = this.client;
    if (!client) {
      return;
    }
    const key = this.config.get('redisLeaderboardKey', { infer: true });
    const pipeline = client.pipeline();
    pipeline.del(key);
    for (const row of rows) {
      if (row.points <= 0n) continue;
      pipeline.zadd(key, Number(row.points), row.playerId);
    }
    await pipeline.exec();
  }

  async cardinality(): Promise<number | null> {
    const client = this.client;
    if (!client) {
      return null;
    }
    const key = this.config.get('redisLeaderboardKey', { infer: true });
    try {
      return await client.zcard(key);
    } catch {
      return null;
    }
  }

  private async rebuildFromPostgres(): Promise<void> {
    const rows = await this.prisma.playerScore.findMany({
      select: { playerId: true, points: true },
    });
    await this.rebuild(rows);
  }
}

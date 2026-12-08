import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp from 'amqplib';
import Redis from 'ioredis';
import { AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';

export type DependencyStatus = {
  status: 'up' | 'down' | 'skipped';
  latencyMs?: number;
  detail?: string;
};

export type HealthReport = {
  ok: boolean;
  status: 'ok' | 'degraded' | 'error';
  checks: {
    postgres: DependencyStatus;
    rabbitmq: DependencyStatus;
    redis: DependencyStatus;
  };
};

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async check(): Promise<HealthReport> {
    const [postgres, rabbitmq, redis] = await Promise.all([
      this.checkPostgres(),
      this.checkRabbit(),
      this.checkRedis(),
    ]);

    const criticalDown = postgres.status === 'down';
    const optionalDown =
      rabbitmq.status === 'down' || redis.status === 'down';

    const status = criticalDown ? 'error' : optionalDown ? 'degraded' : 'ok';

    return {
      ok: !criticalDown,
      status,
      checks: { postgres, rabbitmq, redis },
    };
  }

  private async checkPostgres(): Promise<DependencyStatus> {
    const started = Date.now();
    try {
      // ORM ping — touch a real model without raw SQL.
      await this.prisma.playerScore.findFirst({
        select: { playerId: true },
      });
      return { status: 'up', latencyMs: Date.now() - started };
    } catch (err) {
      this.logger.warn(`postgres health failed: ${String(err)}`);
      return {
        status: 'down',
        latencyMs: Date.now() - started,
        detail: 'unreachable',
      };
    }
  }

  private async checkRabbit(): Promise<DependencyStatus> {
    if (process.env.RABBITMQ_DISABLED === 'true') {
      return { status: 'skipped', detail: 'RABBITMQ_DISABLED' };
    }
    const started = Date.now();
    const url = this.config.get('rabbitmqUrl', { infer: true });
    try {
      const conn = await amqp.connect(url);
      await conn.close();
      return { status: 'up', latencyMs: Date.now() - started };
    } catch (err) {
      this.logger.warn(`rabbitmq health failed: ${String(err)}`);
      return {
        status: 'down',
        latencyMs: Date.now() - started,
        detail: 'unreachable',
      };
    }
  }

  private async checkRedis(): Promise<DependencyStatus> {
    const url = this.config.get('redisUrl', { infer: true });
    if (!url) {
      return { status: 'skipped', detail: 'REDIS_URL unset' };
    }
    const started = Date.now();
    const client = new Redis(url, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      connectTimeout: 2_000,
    });
    try {
      await client.connect();
      const pong = await client.ping();
      await client.quit();
      if (pong !== 'PONG') {
        return {
          status: 'down',
          latencyMs: Date.now() - started,
          detail: `unexpected ping: ${pong}`,
        };
      }
      return { status: 'up', latencyMs: Date.now() - started };
    } catch (err) {
      this.logger.warn(`redis health failed: ${String(err)}`);
      try {
        await client.quit();
      } catch {
        // ignore
      }
      return {
        status: 'down',
        latencyMs: Date.now() - started,
        detail: 'unreachable',
      };
    }
  }
}

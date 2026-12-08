import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp from 'amqplib';
import { randomUUID } from 'crypto';
import { AppConfig } from '../config/configuration';
import { LeaderboardService } from '../leaderboard/leaderboard.service';
import { ROUTING_ROLLBACK, ROUTING_SETTLED } from '../scoring/events';
import { ScoringService } from '../scoring/scoring.service';
import { SimDemoDto, SimRollbackDto, SimSettleDto } from './sim.dto';

@Injectable()
export class SimService {
  private readonly logger = new Logger(SimService.name);

  constructor(
    private readonly scoring: ScoringService,
    private readonly leaderboard: LeaderboardService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async settle(dto: SimSettleDto) {
    const betId = dto.betId ?? randomUUID();
    const settledAt = new Date().toISOString();
    const event = {
      betId,
      playerId: dto.playerId,
      currency: dto.currency.toUpperCase(),
      stake: dto.stake,
      winAmount: dto.winAmount,
      settledAt,
    };

    const result = await this.scoring.applySettled(event);
    await this.publishSafe(ROUTING_SETTLED, event, `settle:${betId}`);

    return {
      event,
      result: serializeResult(result),
      leaderboard: await this.leaderboard.getLeaderboard(dto.playerId),
    };
  }

  async rollback(dto: SimRollbackDto) {
    const event = {
      betId: dto.betId,
      playerId: dto.playerId,
      settledAt: new Date().toISOString(),
    };
    const result = await this.scoring.applyRollback(event);
    await this.publishSafe(
      ROUTING_ROLLBACK,
      event,
      `rollback:${dto.betId}:${Date.now()}`,
    );

    return {
      event,
      result: serializeResult(result),
      leaderboard: dto.playerId
        ? await this.leaderboard.getLeaderboard(dto.playerId)
        : null,
    };
  }

  async demo(dto: SimDemoDto) {
    const count = dto.mode === 'full' ? 15 : 9;
    const players = [randomUUID(), randomUUID(), randomUUID()];
    const applied: Array<{
      betId: string;
      playerId: string;
      winAmount: string;
      currency: string;
      rolledBack?: boolean;
    }> = [];

    for (let i = 0; i < count; i++) {
      const betId = randomUUID();
      const playerId = players[i % players.length];
      const currency = i % 4 === 0 ? 'EUR' : 'USD';
      const winAmount = String(10 + i * 5);
      await this.scoring.applySettled({
        betId,
        playerId,
        currency,
        stake: '10',
        winAmount,
        settledAt: new Date().toISOString(),
      });
      const row: (typeof applied)[number] = {
        betId,
        playerId,
        winAmount,
        currency,
      };
      if (i === Math.floor(count / 2)) {
        await this.scoring.applyRollback({ betId, playerId });
        row.rolledBack = true;
      }
      applied.push(row);
    }

    const boards = await Promise.all(
      players.map(async (playerId) => ({
        playerId,
        board: await this.leaderboard.getLeaderboard(playerId),
      })),
    );

    return { players, applied, boards };
  }

  private async publishSafe(
    routingKey: string,
    payload: unknown,
    messageId: string,
  ): Promise<void> {
    try {
      const url = this.config.get('rabbitmqUrl', { infer: true });
      const exchange = this.config.get('rabbitmqExchange', { infer: true });
      const conn = await amqp.connect(url);
      const ch = await conn.createChannel();
      await ch.assertExchange(exchange, 'topic', { durable: true });
      ch.publish(exchange, routingKey, Buffer.from(JSON.stringify(payload)), {
        contentType: 'application/json',
        deliveryMode: 2,
        messageId,
      });
      await ch.close();
      await conn.close();
    } catch (err) {
      // UI scoring already applied in DB; broker mirror is best-effort for demos.
      this.logger.warn(`sim publish skipped: ${String(err)}`);
    }
  }
}

function serializeResult(result: {
  outcome: string;
  pointsDelta?: bigint;
  reason?: string;
}) {
  return {
    outcome: result.outcome,
    reason: result.reason,
    pointsDelta:
      result.pointsDelta === undefined
        ? undefined
        : result.pointsDelta.toString(),
  };
}

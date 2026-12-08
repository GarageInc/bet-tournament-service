import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { AppConfig } from '../config/configuration';
import { LeaderboardService } from '../leaderboard/leaderboard.service';
import {
  rollbackMessageId,
  settleMessageId,
} from '../messaging/message-id';
import { RabbitPublisherService } from '../messaging/rabbit-publisher.service';
import {
  ROUTING_ROLLBACK,
  ROUTING_SETTLED,
} from '../scoring/events';
import { ScoringService } from '../scoring/scoring.service';
import { SimDemoDto, SimRollbackDto, SimSettleDto } from './sim.dto';

@Injectable()
export class SimService {
  private readonly logger = new Logger(SimService.name);

  constructor(
    private readonly scoring: ScoringService,
    private readonly leaderboard: LeaderboardService,
    private readonly publisher: RabbitPublisherService,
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

    const result = await this.scoring.applySettled(event, {
      messageId: settleMessageId(betId),
      routingKey: ROUTING_SETTLED,
    });
    await this.maybePublish(ROUTING_SETTLED, event, settleMessageId(betId));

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
    const result = await this.scoring.applyRollback(event, {
      messageId: rollbackMessageId(dto.betId),
      routingKey: ROUTING_ROLLBACK,
    });
    await this.maybePublish(
      ROUTING_ROLLBACK,
      event,
      rollbackMessageId(dto.betId),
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
    // Distinct per-seat bases so repeated demos never mint the same totals
    // (old formula made player#2 always land on 109).
    const seatBase = [11, 29, 47];
    const applied: Array<{
      betId: string;
      playerId: string;
      winAmount: string;
      currency: string;
      rolledBack?: boolean;
    }> = [];

    for (let i = 0; i < count; i++) {
      const seat = i % players.length;
      const betId = randomUUID();
      const playerId = players[seat];
      const currency = i % 5 === 0 ? 'EUR' : i % 3 === 0 ? 'GBP' : 'USD';
      const winAmount = String(seatBase[seat] + i * 7 + seat * 3);
      await this.scoring.applySettled(
        {
          betId,
          playerId,
          currency,
          stake: '10',
          winAmount,
          settledAt: new Date().toISOString(),
        },
        {
          messageId: settleMessageId(betId),
          routingKey: ROUTING_SETTLED,
        },
      );
      const row: (typeof applied)[number] = {
        betId,
        playerId,
        winAmount,
        currency,
      };
      if (i === Math.floor(count / 2)) {
        await this.scoring.applyRollback(
          { betId, playerId },
          {
            messageId: rollbackMessageId(betId),
            routingKey: ROUTING_ROLLBACK,
          },
        );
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

  private async maybePublish(
    routingKey: string,
    payload: unknown,
    messageId: string,
  ): Promise<void> {
    if (!this.config.get('simPublishToRabbit', { infer: true })) {
      return;
    }
    try {
      await this.publisher.publish(routingKey, payload, messageId);
    } catch (err) {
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

/**
 * Test producer: publishes bet.settled / bet.rollback to RabbitMQ.
 *
 * Usage:
 *   npm run producer -- settle --player <uuid> --win 100 --currency USD
 *   npm run producer -- rollback --bet <uuid>
 *   npm run producer -- demo
 */
import amqp from 'amqplib';
import { randomUUID } from 'crypto';
import {
  rollbackMessageId,
  settleMessageId,
} from '../messaging/message-id';
import {
  ROUTING_ROLLBACK,
  ROUTING_SETTLED,
} from '../scoring/events';

type Args = Record<string, string | boolean>;

function parseArgs(argv: string[]): { cmd: string; args: Args } {
  const [cmd = 'help', ...rest] = argv;
  const args: Args = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = rest[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    }
  }
  return { cmd, args };
}

async function publish(routingKey: string, payload: unknown, messageId: string) {
  const url = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';
  const exchange = process.env.RABBITMQ_EXCHANGE ?? 'bets';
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
  console.log(`published ${routingKey}`, payload);
}

async function main() {
  const { cmd, args } = parseArgs(process.argv.slice(2));
  const now = new Date().toISOString();

  if (cmd === 'settle') {
    const betId = String(args.bet ?? randomUUID());
    const playerId = String(args.player ?? randomUUID());
    const payload = {
      betId,
      playerId,
      currency: String(args.currency ?? 'USD'),
      stake: String(args.stake ?? '10'),
      winAmount: String(args.win ?? '10'),
      settledAt: now,
    };
    await publish(ROUTING_SETTLED, payload, settleMessageId(betId));
    return;
  }

  if (cmd === 'rollback') {
    const betId = String(args.bet ?? '');
    if (!betId) {
      console.error('--bet <uuid> required');
      process.exit(1);
    }
    const payload = {
      betId,
      playerId: args.player ? String(args.player) : undefined,
      settledAt: now,
    };
    await publish(ROUTING_ROLLBACK, payload, rollbackMessageId(betId));
    return;
  }

  if (cmd === 'demo') {
    const players = [randomUUID(), randomUUID(), randomUUID()];
    for (let i = 0; i < 15; i++) {
      const betId = randomUUID();
      const playerId = players[i % players.length];
      const win = String(10 + i * 3);
      await publish(
        ROUTING_SETTLED,
        {
          betId,
          playerId,
          currency: i % 5 === 0 ? 'EUR' : 'USD',
          stake: '10',
          winAmount: win,
          settledAt: now,
        },
        settleMessageId(betId),
      );
      if (i === 7) {
        await publish(
          ROUTING_ROLLBACK,
          { betId, playerId, settledAt: now },
          rollbackMessageId(betId),
        );
      }
    }
    console.log('demo players:', players);
    console.log(`curl -H "X-Player-Id: ${players[0]}" http://localhost:3000/leaderboard`);
    return;
  }

  console.log(`Usage:
  npm run producer -- settle --player <uuid> --win 100 --currency USD
  npm run producer -- rollback --bet <uuid> [--player <uuid>]
  npm run producer -- demo`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

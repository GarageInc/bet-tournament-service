import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import { createHash } from 'crypto';
import { AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';
import {
  ROUTING_ROLLBACK,
  ROUTING_SETTLED,
  betRollbackSchema,
  betSettledSchema,
} from '../scoring/events';
import { ScoringService } from '../scoring/scoring.service';

@Injectable()
export class RabbitMqConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqConsumer.name);
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private shuttingDown = false;

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    private readonly scoring: ScoringService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (process.env.RABBITMQ_DISABLED === 'true') {
      this.logger.warn('RabbitMQ consumer disabled (RABBITMQ_DISABLED=true)');
      return;
    }
    await this.connectWithRetry();
  }

  async onModuleDestroy(): Promise<void> {
    this.shuttingDown = true;
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // ignore shutdown errors
    }
  }

  private async connectWithRetry(attempt = 1): Promise<void> {
    if (this.shuttingDown) return;
    const url = this.config.get('rabbitmqUrl', { infer: true });
    try {
      this.connection = await amqp.connect(url);
      this.connection.on('error', (err) => {
        this.logger.error(`RabbitMQ connection error: ${String(err)}`);
      });
      this.connection.on('close', () => {
        if (this.shuttingDown) return;
        this.logger.warn('RabbitMQ connection closed; reconnecting…');
        this.channel = null;
        this.connection = null;
        setTimeout(() => {
          void this.connectWithRetry();
        }, 2000);
      });

      this.channel = await this.connection.createChannel();
      const exchange = this.config.get('rabbitmqExchange', { infer: true });
      const queue = this.config.get('rabbitmqQueue', { infer: true });
      const prefetch = this.config.get('rabbitmqPrefetch', { infer: true });

      await this.channel.assertExchange(exchange, 'topic', { durable: true });
      await this.channel.assertExchange(`${exchange}.dlx`, 'topic', {
        durable: true,
      });
      await this.channel.assertQueue(`${queue}.dlq`, { durable: true });
      await this.channel.bindQueue(`${queue}.dlq`, `${exchange}.dlx`, '#');
      await this.channel.assertQueue(queue, {
        durable: true,
        arguments: {
          'x-dead-letter-exchange': `${exchange}.dlx`,
        },
      });
      await this.channel.bindQueue(queue, exchange, ROUTING_SETTLED);
      await this.channel.bindQueue(queue, exchange, ROUTING_ROLLBACK);
      await this.channel.prefetch(prefetch);

      await this.channel.consume(queue, (msg) => {
        if (!msg) return;
        void this.handleMessage(msg);
      });

      this.logger.log(
        `Consuming ${queue} on exchange ${exchange} (prefetch=${prefetch})`,
      );
    } catch (err) {
      const delay = Math.min(30_000, 1000 * 2 ** Math.min(attempt, 5));
      this.logger.error(
        `RabbitMQ connect failed (attempt ${attempt}): ${String(err)}; retry in ${delay}ms`,
      );
      setTimeout(() => {
        void this.connectWithRetry(attempt + 1);
      }, delay);
    }
  }

  private messageId(msg: ConsumeMessage, routingKey: string): string {
    const propId = msg.properties.messageId as string | undefined;
    if (propId && propId.length > 0 && propId.length <= 128) {
      return propId;
    }
    return createHash('sha256')
      .update(routingKey)
      .update(msg.content)
      .digest('hex')
      .slice(0, 64);
  }

  private async handleMessage(msg: ConsumeMessage): Promise<void> {
    const ch = this.channel;
    if (!ch) return;

    const routingKey = msg.fields.routingKey;
    const messageId = this.messageId(msg, routingKey);

    try {
      const already = await this.prisma.processedMessage.findUnique({
        where: { messageId },
      });
      if (already) {
        ch.ack(msg);
        return;
      }

      const raw = JSON.parse(msg.content.toString('utf8')) as unknown;

      if (routingKey === ROUTING_SETTLED) {
        const event = betSettledSchema.parse(raw);
        const result = await this.scoring.applySettled(event);
        this.logger.debug(`settle ${event.betId}: ${result.outcome}`);
      } else if (routingKey === ROUTING_ROLLBACK) {
        const event = betRollbackSchema.parse(raw);
        const result = await this.scoring.applyRollback(event);
        this.logger.debug(`rollback ${event.betId}: ${result.outcome}`);
      } else {
        this.logger.warn(`Unknown routing key ${routingKey}; acking`);
        ch.ack(msg);
        return;
      }

      try {
        await this.prisma.processedMessage.create({
          data: { messageId, routingKey },
        });
      } catch {
        // Unique violation → another worker recorded it; still safe to ack.
      }
      ch.ack(msg);
    } catch (err) {
      this.logger.error(
        `Failed message ${messageId} (${routingKey}): ${String(err)}`,
      );
      const requeue = isTransient(err);
      ch.nack(msg, false, requeue);
    }
  }
}

function isTransient(err: unknown): boolean {
  const msg = String(err);
  return (
    msg.includes('P1001') ||
    msg.includes('P1017') ||
    msg.includes('serialization') ||
    msg.includes('could not serialize') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('timeout')
  );
}

import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import { isTransientBrokerFailure } from '../common/prisma-errors';
import { AppConfig } from '../config/configuration';
import {
  ROUTING_ROLLBACK,
  ROUTING_SETTLED,
  betRollbackSchema,
  betSettledSchema,
} from '../scoring/events';
import { ScoringService } from '../scoring/scoring.service';
import {
  isKnownRoutingKey,
  messageIdFromConsume,
} from './message-id';

@Injectable()
export class RabbitMqConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqConsumer.name);
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private shuttingDown = false;
  private connectGeneration = 0;

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    private readonly scoring: ScoringService,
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
    this.connectGeneration += 1;
    await this.closeQuietly();
  }

  private async closeQuietly(): Promise<void> {
    try {
      await this.channel?.close();
    } catch {
      // ignore
    }
    try {
      await this.connection?.close();
    } catch {
      // ignore
    }
    this.channel = null;
    this.connection = null;
  }

  private async connectWithRetry(attempt = 1): Promise<void> {
    if (this.shuttingDown) return;
    const generation = ++this.connectGeneration;
    const url = this.config.get('rabbitmqUrl', { infer: true });

    await this.closeQuietly();

    try {
      this.connection = await amqp.connect(url);
      this.connection.on('error', (err) => {
        this.logger.error(`RabbitMQ connection error: ${String(err)}`);
      });
      this.connection.on('close', () => {
        if (this.shuttingDown || generation !== this.connectGeneration) return;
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
      // Versioned DLQ name so x-max-length can be set on fresh queues without
      // PRECONDITION_FAILED against older uncapped `.dlq` declarations.
      const dlq = `${queue}.dlq.v2`;
      const dlqMax = this.config.get('rabbitmqDlqMaxLength', { infer: true });
      await this.channel.assertQueue(dlq, {
        durable: true,
        arguments: { 'x-max-length': dlqMax },
      });
      await this.channel.bindQueue(dlq, `${exchange}.dlx`, '#');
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
        if (generation !== this.connectGeneration) return;
        void this.connectWithRetry(attempt + 1);
      }, delay);
    }
  }

  private async handleMessage(msg: ConsumeMessage): Promise<void> {
    const ch = this.channel;
    if (!ch) return;

    const routingKey = msg.fields.routingKey;
    const messageId = messageIdFromConsume(msg, routingKey);

    try {
      if (!isKnownRoutingKey(routingKey)) {
        this.logger.warn(`Unknown routing key ${routingKey}; acking`);
        ch.ack(msg);
        return;
      }

      const raw = JSON.parse(msg.content.toString('utf8')) as unknown;
      const options = { messageId, routingKey };

      if (routingKey === ROUTING_SETTLED) {
        const event = betSettledSchema.parse(raw);
        const result = await this.scoring.applySettled(event, options);
        this.logger.debug(`settle ${event.betId}: ${result.outcome}`);
      } else {
        const event = betRollbackSchema.parse(raw);
        const result = await this.scoring.applyRollback(event, options);
        this.logger.debug(`rollback ${event.betId}: ${result.outcome}`);

        // Incomplete rollback cannot be retried usefully without playerId —
        // park in DLQ instead of marking processed.
        if (
          result.outcome === 'ignored' &&
          result.reason === 'rollback before settle without playerId'
        ) {
          ch.nack(msg, false, false);
          return;
        }
      }

      ch.ack(msg);
    } catch (err) {
      this.logger.error(
        `Failed message ${messageId} (${routingKey}): ${String(err)}`,
      );
      const requeue = isTransientBrokerFailure(err);
      try {
        ch.nack(msg, false, requeue);
      } catch (nackErr) {
        this.logger.error(`nack failed: ${String(nackErr)}`);
      }
    }
  }
}

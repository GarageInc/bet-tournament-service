import {
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, { Channel, ChannelModel } from 'amqplib';
import { AppConfig } from '../config/configuration';

/**
 * Long-lived publisher for optional demo mirroring.
 * Not used on the hot scoring path.
 */
@Injectable()
export class RabbitPublisherService implements OnModuleDestroy {
  private readonly logger = new Logger(RabbitPublisherService.name);
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private connecting: Promise<Channel> | null = null;

  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  async onModuleDestroy(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // ignore
    }
    this.channel = null;
    this.connection = null;
  }

  async publish(
    routingKey: string,
    payload: unknown,
    messageId: string,
  ): Promise<void> {
    const ch = await this.getChannel();
    const exchange = this.config.get('rabbitmqExchange', { infer: true });
    ch.publish(exchange, routingKey, Buffer.from(JSON.stringify(payload)), {
      contentType: 'application/json',
      deliveryMode: 2,
      messageId,
    });
  }

  private async getChannel(): Promise<Channel> {
    if (this.channel) {
      return this.channel;
    }
    if (this.connecting) {
      return this.connecting;
    }
    this.connecting = this.openChannel();
    try {
      return await this.connecting;
    } finally {
      this.connecting = null;
    }
  }

  private async openChannel(): Promise<Channel> {
    const url = this.config.get('rabbitmqUrl', { infer: true });
    const exchange = this.config.get('rabbitmqExchange', { infer: true });
    this.connection = await amqp.connect(url);
    this.connection.on('close', () => {
      this.logger.warn('publisher connection closed');
      this.channel = null;
      this.connection = null;
    });
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(exchange, 'topic', { durable: true });
    return this.channel;
  }
}

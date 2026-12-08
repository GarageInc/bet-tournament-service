import { Module } from '@nestjs/common';
import { ScoringModule } from '../scoring/scoring.module';
import { RabbitMqConsumer } from './rabbitmq.consumer';
import { RabbitPublisherService } from './rabbit-publisher.service';

@Module({
  imports: [ScoringModule],
  providers: [RabbitMqConsumer, RabbitPublisherService],
  exports: [RabbitPublisherService],
})
export class MessagingModule {}

import { Module } from '@nestjs/common';
import { ScoringModule } from '../scoring/scoring.module';
import { RabbitMqConsumer } from './rabbitmq.consumer';

@Module({
  imports: [ScoringModule],
  providers: [RabbitMqConsumer],
})
export class MessagingModule {}

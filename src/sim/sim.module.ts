import { Module } from '@nestjs/common';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { MessagingModule } from '../messaging/messaging.module';
import { ScoringModule } from '../scoring/scoring.module';
import { SimController } from './sim.controller';
import { SimService } from './sim.service';

@Module({
  imports: [ScoringModule, LeaderboardModule, MessagingModule],
  controllers: [SimController],
  providers: [SimService],
})
export class SimModule {}

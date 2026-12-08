import { Module } from '@nestjs/common';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { ScoringService } from './scoring.service';

@Module({
  imports: [LeaderboardModule],
  providers: [ScoringService],
  exports: [ScoringService],
})
export class ScoringModule {}

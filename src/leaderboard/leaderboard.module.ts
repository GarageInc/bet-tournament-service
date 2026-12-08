import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../config/configuration';
import { LeaderboardController } from './leaderboard.controller';
import { LeaderboardRankStore } from './leaderboard-rank.store';
import { LeaderboardService } from './leaderboard.service';
import { PostgresLeaderboardRankStore } from './postgres-leaderboard-rank.store';
import { RedisLeaderboardRankStore } from './redis-leaderboard-rank.store';

@Module({
  controllers: [LeaderboardController],
  providers: [
    LeaderboardService,
    PostgresLeaderboardRankStore,
    RedisLeaderboardRankStore,
    {
      provide: LeaderboardRankStore,
      inject: [
        ConfigService,
        PostgresLeaderboardRankStore,
        RedisLeaderboardRankStore,
      ],
      useFactory: (
        config: ConfigService<AppConfig, true>,
        postgres: PostgresLeaderboardRankStore,
        redis: RedisLeaderboardRankStore,
      ) => {
        const url = config.get('redisUrl', { infer: true });
        return url ? redis : postgres;
      },
    },
  ],
  exports: [LeaderboardService, LeaderboardRankStore],
})
export class LeaderboardModule {}

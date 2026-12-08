import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../config/configuration';
import { MetricsService } from '../metrics/metrics.service';
import { LeaderboardRankStore } from './leaderboard-rank.store';

export type LeaderboardEntry = {
  rank: number;
  playerId: string;
  points: string;
};

export type LeaderboardResponse = {
  top: LeaderboardEntry[];
  me: LeaderboardEntry | null;
};

@Injectable()
export class LeaderboardService {
  constructor(
    private readonly ranks: LeaderboardRankStore,
    private readonly config: ConfigService<AppConfig, true>,
    private readonly metrics: MetricsService,
  ) {}

  async getLeaderboard(playerId: string): Promise<LeaderboardResponse> {
    const topN = this.config.get('leaderboardTopN', { infer: true });
    const started = Date.now();
    try {
      return await this.ranks.getLeaderboard(playerId, topN);
    } finally {
      this.metrics.observeLeaderboard(Date.now() - started);
    }
  }
}

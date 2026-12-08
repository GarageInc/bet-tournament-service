import { Injectable } from '@nestjs/common';

type Counters = {
  settleApplied: number;
  settleDuplicate: number;
  settleIgnored: number;
  rollbackApplied: number;
  rollbackDuplicate: number;
  rollbackIgnored: number;
  writeRetries: number;
  leaderboardReads: number;
  redisRebuilds: number;
  redisDriftDetected: number;
};

@Injectable()
export class MetricsService {
  private readonly startedAt = Date.now();
  private readonly counters: Counters = {
    settleApplied: 0,
    settleDuplicate: 0,
    settleIgnored: 0,
    rollbackApplied: 0,
    rollbackDuplicate: 0,
    rollbackIgnored: 0,
    writeRetries: 0,
    leaderboardReads: 0,
    redisRebuilds: 0,
    redisDriftDetected: 0,
  };
  private leaderboardLatencyMsTotal = 0;

  inc(
    key: keyof Omit<Counters, never>,
    by = 1,
  ): void {
    this.counters[key] += by;
  }

  observeLeaderboard(latencyMs: number): void {
    this.counters.leaderboardReads += 1;
    this.leaderboardLatencyMsTotal += latencyMs;
  }

  snapshot() {
    const reads = this.counters.leaderboardReads;
    return {
      uptimeSec: Math.floor((Date.now() - this.startedAt) / 1000),
      counters: { ...this.counters },
      leaderboardAvgLatencyMs:
        reads === 0
          ? 0
          : Math.round((this.leaderboardLatencyMsTotal / reads) * 1000) / 1000,
    };
  }
}

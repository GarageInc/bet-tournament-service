import { MetricsService } from './metrics.service';

describe('MetricsService', () => {
  it('increments counters and averages leaderboard latency', () => {
    const metrics = new MetricsService();
    metrics.inc('settleApplied');
    metrics.inc('settleApplied', 2);
    metrics.observeLeaderboard(10);
    metrics.observeLeaderboard(30);

    const snap = metrics.snapshot();
    expect(snap.counters.settleApplied).toBe(3);
    expect(snap.counters.leaderboardReads).toBe(2);
    expect(snap.leaderboardAvgLatencyMs).toBe(20);
    expect(snap.uptimeSec).toBeGreaterThanOrEqual(0);
  });
});

import { LeaderboardResponse } from './leaderboard.service';

/**
 * Rank/top projection. Postgres remains the source of truth for points;
 * implementations may accelerate reads (e.g. Redis ZSET).
 */
export abstract class LeaderboardRankStore {
  abstract applyDelta(playerId: string, delta: bigint): Promise<void>;

  abstract replaceScore(playerId: string, points: bigint): Promise<void>;

  abstract getLeaderboard(
    playerId: string,
    topN: number,
  ): Promise<LeaderboardResponse>;

  /** Optional warm-up / rebuild from authoritative rows. */
  rebuild?(rows: Array<{ playerId: string; points: bigint }>): Promise<void>;

  /** Members with positive score in the projection; null if unavailable. */
  cardinality?(): Promise<number | null>;
}

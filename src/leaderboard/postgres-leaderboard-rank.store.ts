import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderboardRankStore } from './leaderboard-rank.store';
import { LeaderboardEntry, LeaderboardResponse } from './leaderboard.service';

/** Authoritative Prisma path — used when Redis is off or as fallback. */
@Injectable()
export class PostgresLeaderboardRankStore extends LeaderboardRankStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async applyDelta(_playerId: string, _delta: bigint): Promise<void> {
    // Scores already live in player_scores via ScoringService.
  }

  async replaceScore(_playerId: string, _points: bigint): Promise<void> {
    // no-op — Postgres table is updated by scoring.
  }

  async getLeaderboard(
    playerId: string,
    topN: number,
  ): Promise<LeaderboardResponse> {
    const topRows = await this.prisma.playerScore.findMany({
      orderBy: [{ points: 'desc' }, { playerId: 'asc' }],
      take: topN,
      select: { playerId: true, points: true },
    });

    const top: LeaderboardEntry[] = topRows.map((row, i) => ({
      rank: i + 1,
      playerId: row.playerId,
      points: row.points.toString(),
    }));

    const meScore = await this.prisma.playerScore.findUnique({
      where: { playerId },
      select: { playerId: true, points: true },
    });

    if (!meScore) {
      return { top, me: null };
    }

    const ahead = await this.prisma.playerScore.count({
      where: {
        OR: [
          { points: { gt: meScore.points } },
          {
            AND: [
              { points: meScore.points },
              { playerId: { lt: playerId } },
            ],
          },
        ],
      },
    });

    return {
      top,
      me: {
        rank: ahead + 1,
        playerId: meScore.playerId,
        points: meScore.points.toString(),
      },
    };
  }
}

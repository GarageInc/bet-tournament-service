import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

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
  constructor(private readonly prisma: PrismaService) {}

  async getLeaderboard(playerId: string): Promise<LeaderboardResponse> {
    const topRows = await this.prisma.playerScore.findMany({
      orderBy: [{ points: 'desc' }, { playerId: 'asc' }],
      take: 100,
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

    // Competition rank: 1 + number of players strictly ahead
    // (more points, or same points with lexicographically smaller playerId).
    const ahead = await this.prisma.$queryRaw<[{ cnt: bigint }]>`
      SELECT COUNT(*)::bigint AS cnt
      FROM player_scores
      WHERE points > ${meScore.points}
         OR (points = ${meScore.points} AND player_id < ${playerId}::uuid)
    `;

    const rank = Number(ahead[0].cnt) + 1;

    return {
      top,
      me: {
        rank,
        playerId: meScore.playerId,
        points: meScore.points.toString(),
      },
    };
  }

  /** Health/debug helper — not exposed publicly. */
  async countPlayers(): Promise<number> {
    return this.prisma.playerScore.count();
  }
}

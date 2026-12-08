import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../config/configuration';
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async getLeaderboard(playerId: string): Promise<LeaderboardResponse> {
    const topN = this.config.get('leaderboardTopN', { infer: true });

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

    // Competition rank via Prisma (no raw SQL): 1 + players strictly ahead.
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

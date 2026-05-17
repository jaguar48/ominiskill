import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const XP_THRESHOLDS = [0, 100, 250, 500, 1000, 2000, 3500, 5000, 7500, 10000];

@Injectable()
export class GamificationService {
  private readonly logger = new Logger(GamificationService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getMyStats(userId: string) {
    const gami = await this.prisma.gamification.findUnique({
      where: { userId },
      include: {
        badges: {
          include: { badge: true },
          orderBy: { awardedAt: 'desc' },
        },
        xpHistory: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!gami) throw new NotFoundException('Gamification profile not found');

    const rank = await this.prisma.gamification.count({
      where: { xp: { gt: gami.xp } },
    });

    return {
      ...gami,
      rank: rank + 1,
      nextLevelXp: this.nextLevelThreshold(gami.level),
      currentLevelXp: this.nextLevelThreshold(gami.level - 1),
      progressPercent: this.levelProgress(gami.xp, gami.level),
    };
  }

  async awardXp(userId: string, amount: number, reason: string): Promise<void> {
    const gami = await this.prisma.gamification.findUnique({ where: { userId } });
    if (!gami) throw new NotFoundException('Gamification profile not found');

    const newXp = gami.xp + amount;
    const newLevel = this.calculateLevel(newXp);

    await this.prisma.gamification.update({
      where: { userId },
      data: { xp: newXp, level: newLevel, lastActiveAt: new Date() },
    });

    await this.prisma.xpTransaction.create({
      data: { gamificationId: gami.id, amount, reason },
    });

    await this.checkAndAwardBadges(userId, gami.id, newXp);

    if (newLevel > gami.level) {
      this.logger.log(`🎉 ${userId} levelled up: ${gami.level} → ${newLevel}`);
    }
  }

  async updateStreak(userId: string) {
    const gami = await this.prisma.gamification.findUnique({ where: { userId } });
    if (!gami) throw new NotFoundException('Gamification profile not found');

    const now = new Date();
    let newStreak = gami.streak;
    let bonusAwarded = false;

    if (gami.lastActiveAt) {
      const hoursDiff = (now.getTime() - gami.lastActiveAt.getTime()) / 3_600_000;
      if (hoursDiff >= 20 && hoursDiff <= 28) {
        newStreak += 1;
        if (newStreak % 7 === 0) {
          await this.awardXp(userId, 50, `${newStreak}-day streak bonus`);
          bonusAwarded = true;
        }
      } else if (hoursDiff > 28) {
        newStreak = 1;
      }
    } else {
      newStreak = 1;
    }

    await this.prisma.gamification.update({
      where: { userId },
      data: { streak: newStreak, lastActiveAt: now },
    });

    return { streak: newStreak, bonusAwarded };
  }

  async getLeaderboard(limit = 20) {
    return this.prisma.gamification.findMany({
      take: limit,
      orderBy: { xp: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        badges: {
          include: { badge: true },
          take: 3,
          orderBy: { awardedAt: 'desc' },
        },
      },
    });
  }

  async getAllBadges() {
    return this.prisma.badge.findMany({ orderBy: { xpRequired: 'asc' } });
  }

  private calculateLevel(xp: number): number {
    for (let i = XP_THRESHOLDS.length - 1; i >= 0; i--) {
      if (xp >= XP_THRESHOLDS[i]) return i + 1;
    }
    return 1;
  }

  private nextLevelThreshold(level: number): number {
    return XP_THRESHOLDS[level] ?? XP_THRESHOLDS[XP_THRESHOLDS.length - 1];
  }

  private levelProgress(xp: number, level: number): number {
    const current = this.nextLevelThreshold(level - 1);
    const next = this.nextLevelThreshold(level);
    if (next === current) return 100;
    return Math.min(100, Math.round(((xp - current) / (next - current)) * 100));
  }

  private async checkAndAwardBadges(
    userId: string,
    gamificationId: string,
    xp: number,
  ): Promise<void> {
    const eligible = await this.prisma.badge.findMany({
      where: { xpRequired: { lte: xp } },
    });

    for (const badge of eligible) {
      const already = await this.prisma.userBadge.findUnique({
        where: { gamificationId_badgeId: { gamificationId, badgeId: badge.id } },
      });
      if (!already) {
        await this.prisma.userBadge.create({
          data: { gamificationId, badgeId: badge.id },
        });
        this.logger.log(`🏅 Badge "${badge.name}" awarded to ${userId}`);
      }
    }
  }
}

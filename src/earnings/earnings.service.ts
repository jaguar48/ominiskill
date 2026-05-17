import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EarningsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyEarnings(userId: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({ where: { userId } });
    if (!teacher) throw new NotFoundException('Teacher profile not found');

    const [transactions, summary] = await Promise.all([
      this.prisma.earningTransaction.findMany({
        where: { teacherId: teacher.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          booking: {
            include: {
              student: { select: { firstName: true, lastName: true } },
              lesson: { select: { scheduledAt: true } },
            },
          },
        },
      }),
      this.prisma.earningTransaction.aggregate({
        where: { teacherId: teacher.id, type: { not: 'WITHDRAWAL' } },
        _sum: { amountUsd: true },
      }),
      this.prisma.earningTransaction.aggregate({
        where: { teacherId: teacher.id, type: 'WITHDRAWAL' },
        _sum: { amountUsd: true },
      }),
    ]);

    const totalEarned = Number(summary._sum.amountUsd ?? 0);
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const thisMonth = transactions
      .filter((t) => t.createdAt >= monthAgo && t.type !== 'WITHDRAWAL')
      .reduce((sum, t) => sum + Number(t.amountUsd), 0);

    // Group by month for chart
    const byMonth = this.groupByMonth(transactions);

    return {
      summary: {
        totalEarned,
        thisMonth,
        hourlyRate: Number(teacher.hourlyRateUsd),
        completedLessons: teacher.totalStudents,
        pendingWithdrawal: totalEarned, // simplified — no withdrawal tracking yet
      },
      transactions,
      byMonth,
    };
  }

  /**
   * Called by BookingsService when a lesson is completed.
   * Creates an earning record for the teacher.
   */
  async recordLessonEarning(
    teacherId: string,
    bookingId: string,
    amountUsd: number,
    description: string,
  ): Promise<void> {
    await this.prisma.earningTransaction.create({
      data: {
        teacherId,
        bookingId,
        type: 'LESSON_COMPLETED',
        amountUsd,
        description,
      },
    });
  }

  async getAdminEarningsOverview() {
    const [totalRevenue, byMonth, topEarners] = await Promise.all([
      this.prisma.earningTransaction.aggregate({
        where: { type: 'LESSON_COMPLETED' },
        _sum: { amountUsd: true },
        _count: { id: true },
      }),
      this.prisma.earningTransaction.findMany({
        where: { type: 'LESSON_COMPLETED' },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: { amountUsd: true, createdAt: true },
      }),
      this.prisma.earningTransaction.groupBy({
        by: ['teacherId'],
        _sum: { amountUsd: true },
        orderBy: { _sum: { amountUsd: 'desc' } },
        take: 5,
      }),
    ]);

    return {
      totalRevenue: Number(totalRevenue._sum.amountUsd ?? 0),
      totalTransactions: totalRevenue._count.id,
      byMonth: this.groupByMonth(byMonth),
      topEarners,
    };
  }

  private groupByMonth(
    transactions: { amountUsd: any; createdAt: Date; type?: string }[],
  ): { month: string; amount: number }[] {
    const months: Record<string, number> = {};
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    for (const tx of transactions) {
      if (tx.type === 'WITHDRAWAL') continue;
      const d = new Date(tx.createdAt);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      months[key] = (months[key] || 0) + Number(tx.amountUsd);
    }

    return Object.entries(months).map(([month, amount]) => ({ month, amount }));
  }
}

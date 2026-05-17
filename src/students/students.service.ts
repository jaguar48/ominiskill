import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Dashboard summary ─────────────────────────────────────────────────────

  async getDashboard(userId: string) {
    const [user, gami, upcomingLessons, enrollments] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          studentProfile: true,
          subscription: true,
        },
      }),
      this.prisma.gamification.findUnique({
        where: { userId },
        include: {
          badges: { include: { badge: true }, take: 5, orderBy: { awardedAt: 'desc' } },
        },
      }),
      this.prisma.lesson.findMany({
        where: {
          bookings: { some: { studentId: userId } },
          status: 'SCHEDULED',
          scheduledAt: { gte: new Date() },
        },
        orderBy: { scheduledAt: 'asc' },
        take: 3,
        include: {
          teacher: {
            include: {
              user: { select: { firstName: true, lastName: true, avatarUrl: true } },
            },
          },
        },
      }),
      this.prisma.enrollment.findMany({
        where: { student: { userId } },
        take: 4,
        orderBy: { enrolledAt: 'desc' },
        include: {
          course: {
            select: { id: true, title: true, category: true, level: true, coverUrl: true },
          },
        },
      }),
    ]);

    if (!user) throw new NotFoundException('User not found');

    // Weekly XP history (last 7 days)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const xpHistory = await this.prisma.xpTransaction.findMany({
      where: {
        gamification: { userId },
        createdAt: { gte: weekAgo },
      },
      orderBy: { createdAt: 'asc' },
    });

    const weeklyXp = this.groupXpByDay(xpHistory);

    return {
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        ageGroup: user.ageGroup,
        englishLevel: user.studentProfile?.englishLevel,
        subscription: user.subscription?.plan,
      },
      gamification: gami
        ? {
            xp: gami.xp,
            level: gami.level,
            streak: gami.streak,
            badges: gami.badges,
          }
        : null,
      upcomingLessons,
      recentCourses: enrollments,
      weeklyXp,
    };
  }

  // ── Progress ──────────────────────────────────────────────────────────────

  async getProgress(userId: string) {
    const student = await this.prisma.studentProfile.findUnique({
      where: { userId },
      include: {
        enrollments: {
          include: {
            course: {
              include: {
                modules: {
                  include: { contents: { where: { isPublished: true } } },
                },
              },
            },
          },
        },
        progress: true,
      },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    const courses = student.enrollments.map((enrollment) => {
      const allContents = enrollment.course.modules.flatMap((m) => m.contents);
      const completed = student.progress.filter(
        (p) => p.completed && allContents.some((c) => c.id === p.contentId),
      );
      const avgScore =
        completed.filter((p) => p.score !== null).reduce((sum, p) => sum + (p.score ?? 0), 0) /
        (completed.filter((p) => p.score !== null).length || 1);

      return {
        courseId: enrollment.courseId,
        title: enrollment.course.title,
        category: enrollment.course.category,
        level: enrollment.course.level,
        totalContents: allContents.length,
        completedContents: completed.length,
        progressPercent:
          allContents.length > 0
            ? Math.round((completed.length / allContents.length) * 100)
            : 0,
        averageScore: Math.round(avgScore),
        completedAt: enrollment.completedAt,
      };
    });

    const totalCompleted = courses.reduce((sum, c) => sum + c.completedContents, 0);
    const totalContents = courses.reduce((sum, c) => sum + c.totalContents, 0);

    return {
      courses,
      summary: {
        totalCourses: courses.length,
        completedCourses: courses.filter((c) => c.progressPercent === 100).length,
        overallProgress:
          totalContents > 0 ? Math.round((totalCompleted / totalContents) * 100) : 0,
      },
    };
  }

  // ── Schedule ─────────────────────────────────────────────────────────────

  async getSchedule(userId: string) {
    const [upcoming, past] = await Promise.all([
      this.prisma.booking.findMany({
        where: {
          studentId: userId,
          lesson: { scheduledAt: { gte: new Date() } },
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
        orderBy: { lesson: { scheduledAt: 'asc' } },
        include: {
          lesson: true,
          teacher: {
            include: {
              user: { select: { firstName: true, lastName: true, avatarUrl: true } },
            },
          },
        },
      }),
      this.prisma.booking.findMany({
        where: {
          studentId: userId,
          status: { in: ['COMPLETED', 'CANCELLED'] },
        },
        orderBy: { lesson: { scheduledAt: 'desc' } },
        take: 10,
        include: {
          lesson: true,
          teacher: {
            include: {
              user: { select: { firstName: true, lastName: true, avatarUrl: true } },
            },
          },
        },
      }),
    ]);

    return { upcoming, past };
  }

  // ── Update student profile ────────────────────────────────────────────────

  async updateStudentProfile(
    userId: string,
    data: { englishLevel?: string; learningGoal?: string },
  ) {
    return this.prisma.studentProfile.update({
      where: { userId },
      data,
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private groupXpByDay(
    transactions: { amount: number; createdAt: Date }[],
  ): { day: string; xp: number }[] {
    const days: Record<string, number> = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days[dayNames[d.getDay()]] = 0;
    }

    for (const tx of transactions) {
      const day = dayNames[tx.createdAt.getDay()];
      if (days[day] !== undefined) days[day] += tx.amount;
    }

    return Object.entries(days).map(([day, xp]) => ({ day, xp }));
  }
}

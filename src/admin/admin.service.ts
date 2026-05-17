import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Platform stats ────────────────────────────────────────────────────────

  async getDashboardStats() {
    const [
      totalUsers,
      totalTeachers,
      totalStudents,
      totalCourses,
      totalBookings,
      completedBookings,
      activeLessons,
      newUsersThisWeek,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.teacherProfile.count(),
      this.prisma.studentProfile.count(),
      this.prisma.course.count({ where: { isPublished: true } }),
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { status: 'COMPLETED' } }),
      this.prisma.lesson.count({ where: { status: 'LIVE' } }),
      this.prisma.user.count({
        where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      }),
    ]);

    // Recent registrations (last 7 days by day)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentUsers = await this.prisma.user.findMany({
      where: { createdAt: { gte: weekAgo } },
      select: { createdAt: true, role: true },
      orderBy: { createdAt: 'asc' },
    });

    // Top teachers by rating
    const topTeachers = await this.prisma.teacherProfile.findMany({
      take: 5,
      orderBy: { rating: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    return {
      stats: {
        totalUsers,
        totalTeachers,
        totalStudents,
        totalCourses,
        totalBookings,
        completedBookings,
        activeLessons,
        newUsersThisWeek,
        completionRate:
          totalBookings > 0
            ? Math.round((completedBookings / totalBookings) * 100)
            : 0,
      },
      topTeachers,
      recentActivity: recentUsers,
    };
  }

  // ── Users management ──────────────────────────────────────────────────────

  async listUsers(page: number, pageSize: number, search?: string, role?: string) {
    const skip = (page - 1) * pageSize;
    const where: any = {
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(role ? { role } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          isVerified: true,
          ageGroup: true,
          createdAt: true,
          subscription: { select: { plan: true } },
          gamification: { select: { xp: true, level: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async toggleUserActive(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive },
      select: { id: true, isActive: true },
    });
  }

  async changeUserRole(userId: string, role: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
      select: { id: true, role: true },
    });
  }

  // ── Teachers management ───────────────────────────────────────────────────

  async listTeachers(page: number, pageSize: number, search?: string) {
    const skip = (page - 1) * pageSize;
    const where: any = search
      ? {
          user: {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          },
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.teacherProfile.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              avatarUrl: true,
              isActive: true,
              createdAt: true,
            },
          },
          _count: { select: { bookings: true, courses: true, reviews: true } },
        },
      }),
      this.prisma.teacherProfile.count({ where }),
    ]);

    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async verifyTeacher(teacherId: string) {
    return this.prisma.teacherProfile.update({
      where: { id: teacherId },
      data: { isVerified: true },
      select: { id: true, isVerified: true },
    });
  }

  async unverifyTeacher(teacherId: string) {
    return this.prisma.teacherProfile.update({
      where: { id: teacherId },
      data: { isVerified: false },
      select: { id: true, isVerified: true },
    });
  }

  // ── Courses management ────────────────────────────────────────────────────

  async listCourses(page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;
    const [data, total] = await Promise.all([
      this.prisma.course.findMany({
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          teacher: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
          _count: { select: { enrollments: true } },
        },
      }),
      this.prisma.course.count(),
    ]);
    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async toggleCoursePublished(courseId: string) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    return this.prisma.course.update({
      where: { id: courseId },
      data: { isPublished: !course.isPublished },
      select: { id: true, isPublished: true },
    });
  }

  // ── Platform analytics ────────────────────────────────────────────────────

  async getAnalytics() {
    const [
      bookingsByStatus,
      topCourses,
      usersByRole,
      recentBookings,
    ] = await Promise.all([
      this.prisma.booking.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      this.prisma.course.findMany({
        where: { isPublished: true },
        orderBy: { enrollments: { _count: 'desc' } },
        take: 5,
        select: {
          id: true,
          title: true,
          category: true,
          _count: { select: { enrollments: true } },
        },
      }),
      this.prisma.user.groupBy({
        by: ['role'],
        _count: { role: true },
      }),
      this.prisma.booking.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          student: { select: { firstName: true, lastName: true } },
          teacher: { include: { user: { select: { firstName: true, lastName: true } } } },
          lesson: { select: { scheduledAt: true, status: true } },
        },
      }),
    ]);

    return { bookingsByStatus, topCourses, usersByRole, recentBookings };
  }
}

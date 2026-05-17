import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BaseRepository } from '../common/abstract/base.repository';
import { TeacherProfile, CourseCategory } from '@prisma/client';

const PUBLIC_INCLUDE = {
  user: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      email: true,
    },
  },
  reviews: {
    where: { isPublic: true },
    select: {
      rating: true,
      comment: true,
      createdAt: true,
      author: { select: { firstName: true, avatarUrl: true } },
    },
    take: 3,
    orderBy: { createdAt: 'desc' as const },
  },
  _count: { select: { courses: true, bookings: true } },
};

@Injectable()
export class TeachersRepository extends BaseRepository<TeacherProfile> {
  protected readonly modelName = 'teacherProfile';

  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async findAllPublic(
    page: number,
    pageSize: number,
    category?: CourseCategory,
  ) {
    return this.findAll(
      page,
      pageSize,
      {
        isVerified: true,
        ...(category ? { specializations: { has: category } } : {}),
      },
      PUBLIC_INCLUDE,
      { rating: 'desc' },
    );
  }

  async findByIdPublic(id: string) {
    return this.prisma.teacherProfile.findUnique({
      where: { id },
      include: {
        ...PUBLIC_INCLUDE,
        courses: {
          where: { isPublished: true },
          select: {
            id: true,
            title: true,
            category: true,
            level: true,
            coverUrl: true,
            durationHours: true,
            _count: { select: { enrollments: true } },
          },
        },
      },
    });
  }

  async findByUserId(userId: string) {
    return this.prisma.teacherProfile.findUnique({
      where: { userId },
      include: {
        lessons: {
          orderBy: { scheduledAt: 'asc' },
          take: 10,
          where: { scheduledAt: { gte: new Date() } },
        },
        courses: true,
        _count: { select: { bookings: true, reviews: true } },
      },
    });
  }

  async updateRating(teacherId: string): Promise<void> {
    const agg = await this.prisma.review.aggregate({
      where: { teacherId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await this.prisma.teacherProfile.update({
      where: { id: teacherId },
      data: {
        rating: agg._avg.rating ?? 0,
        totalReviews: agg._count.rating,
      },
    });
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BaseRepository } from '../common/abstract/base.repository';
import { Course, CourseCategory, AgeGroup } from '@prisma/client';

const COURSE_INCLUDE = {
  teacher: {
    include: {
      user: {
        select: { firstName: true, lastName: true, avatarUrl: true },
      },
    },
  },
  _count: { select: { enrollments: true } },
};

@Injectable()
export class CoursesRepository extends BaseRepository<Course> {
  protected readonly modelName = 'course';

  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async findPublished(
    page: number,
    pageSize: number,
    category?: CourseCategory,
    ageGroup?: AgeGroup,
    search?: string,
  ) {
    return this.findAll(
      page,
      pageSize,
      {
        isPublished: true,
        ...(category ? { category } : {}),
        ...(ageGroup ? { ageGroup } : {}),
        ...(search
          ? { title: { contains: search, mode: 'insensitive' as const } }
          : {}),
      },
      COURSE_INCLUDE,
      [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    );
  }

  async findWithCurriculum(id: string) {
    return this.prisma.course.findUnique({
      where: { id },
      include: {
        ...COURSE_INCLUDE,
        modules: {
          orderBy: { position: 'asc' },
          include: {
            contents: {
              orderBy: { position: 'asc' },
              where: { isPublished: true },
            },
          },
        },
      },
    });
  }
}

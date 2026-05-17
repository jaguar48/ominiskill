import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BaseRepository } from '../common/abstract/base.repository';
import { User } from '@prisma/client';

@Injectable()
export class UsersRepository extends BaseRepository<User> {
  protected readonly modelName = 'user';

  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findWithFullProfile(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        studentProfile: {
          include: {
            enrollments: {
              include: { course: { select: { id: true, title: true, category: true, level: true } } },
              take: 5,
              orderBy: { enrolledAt: 'desc' },
            },
          },
        },
        teacherProfile: true,
        parentProfile:  true,
        subscription:   true,
        gamification: {
          include: {
            badges: { include: { badge: true }, orderBy: { awardedAt: 'desc' }, take: 5 },
          },
        },
      },
    });
  }

  async findAllPaginated(page: number, pageSize: number, search?: string) {
    const where = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { firstName: { contains: search, mode: 'insensitive' as const } },
            { lastName: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    return this.findAll(page, pageSize, where, { subscription: true });
  }
}

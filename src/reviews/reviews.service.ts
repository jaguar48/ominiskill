import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async createReview(authorId: string, dto: CreateReviewDto) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { id: dto.teacherId },
    });
    if (!teacher) throw new NotFoundException('Teacher not found');

    // Must have completed at least one booking with this teacher
    const completedBooking = await this.prisma.booking.findFirst({
      where: { studentId: authorId, teacherId: dto.teacherId, status: 'COMPLETED' },
    });
    if (!completedBooking) {
      throw new ForbiddenException(
        'You can only review a teacher after completing a lesson with them',
      );
    }

    const existing = await this.prisma.review.findUnique({
      where: { authorId_teacherId: { authorId, teacherId: dto.teacherId } },
    });
    if (existing) throw new ConflictException('You have already reviewed this teacher');

    const review = await this.prisma.review.create({
      data: { authorId, teacherId: dto.teacherId, rating: dto.rating, comment: dto.comment },
      include: {
        author: { select: { firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    await this.updateTeacherRating(dto.teacherId);
    return review;
  }

  async getTeacherReviews(teacherId: string, page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;
    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { teacherId, isPublic: true },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { firstName: true, lastName: true, avatarUrl: true } },
        },
      }),
      this.prisma.review.count({ where: { teacherId, isPublic: true } }),
    ]);

    const agg = await this.prisma.review.aggregate({
      where: { teacherId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      data,
      meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
      summary: { averageRating: agg._avg.rating ?? 0, totalReviews: agg._count.rating },
    };
  }

  private async updateTeacherRating(teacherId: string): Promise<void> {
    const agg = await this.prisma.review.aggregate({
      where: { teacherId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await this.prisma.teacherProfile.update({
      where: { id: teacherId },
      data: { rating: agg._avg.rating ?? 0, totalReviews: agg._count.rating },
    });
  }
}

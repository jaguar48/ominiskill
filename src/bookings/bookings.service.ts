import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async createBooking(studentUserId: string, dto: CreateBookingDto) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { id: dto.teacherId },
      include: { user: true },
    });
    if (!teacher || !teacher.isVerified)
      throw new NotFoundException('Teacher not found or not verified');

    const scheduledAt = new Date(dto.scheduledAt);
    if (scheduledAt <= new Date())
      throw new BadRequestException('Cannot schedule a lesson in the past');

    // Check teacher has no conflict at that time
    const conflict = await this.prisma.lesson.findFirst({
      where: {
        teacherId: dto.teacherId,
        status: { in: ['SCHEDULED', 'LIVE'] },
        scheduledAt: {
          gte: new Date(scheduledAt.getTime() - 60 * 60 * 1000),
          lte: new Date(scheduledAt.getTime() + 60 * 60 * 1000),
        },
      },
    });
    if (conflict)
      throw new BadRequestException('Teacher is not available at this time');

    return this.prisma.$transaction(async (tx) => {
      const lesson = await tx.lesson.create({
        data: {
          teacherId: dto.teacherId,
          courseId: dto.courseId,
          title: `1-on-1 with ${teacher.user.firstName} ${teacher.user.lastName}`,
          scheduledAt,
          durationMin: dto.durationMin ?? 50,
          status: 'SCHEDULED',
        },
      });

      const booking = await tx.booking.create({
        data: {
          studentId: studentUserId,
          lessonId: lesson.id,
          teacherId: dto.teacherId,
          status: 'CONFIRMED',
        },
        include: {
          lesson: true,
          teacher: {
            include: {
              user: { select: { firstName: true, lastName: true, avatarUrl: true } },
            },
          },
        },
      });

      return booking;
    });
  }

  async cancelBooking(bookingId: string, userId: string, dto: CancelBookingDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { lesson: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.studentId !== userId)
      throw new ForbiddenException('Not your booking');
    if (booking.status === 'CANCELLED')
      throw new BadRequestException('Booking is already cancelled');

    const hoursUntil =
      (booking.lesson.scheduledAt.getTime() - Date.now()) / 3_600_000;
    if (hoursUntil < 12)
      throw new BadRequestException('Cannot cancel within 12 hours of the lesson');

    return this.prisma.$transaction(async (tx) => {
      await tx.lesson.update({
        where: { id: booking.lessonId },
        data: { status: 'CANCELLED' },
      });
      return tx.booking.update({
        where: { id: bookingId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason: dto.reason,
        },
      });
    });
  }

  async completeBooking(bookingId: string, teacherUserId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { teacher: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.teacher.userId !== teacherUserId)
      throw new ForbiddenException('Not your booking');

    return this.prisma.$transaction(async (tx) => {
      await tx.lesson.update({
        where: { id: booking.lessonId },
        data: { status: 'COMPLETED' },
      });

      // Increment teacher's total students if first time
      await tx.teacherProfile.update({
        where: { id: booking.teacherId },
        data: { totalStudents: { increment: 1 } },
      });

      // Award student XP for completing a live lesson
      const student = await tx.user.findUnique({ where: { id: booking.studentId } });
      if (student) {
        await tx.gamification.update({
          where: { userId: student.id },
          data: { xp: { increment: 100 }, lastActiveAt: new Date() },
        });
      }

      return tx.booking.update({
        where: { id: bookingId },
        data: { status: 'COMPLETED' },
      });
    });
  }

  async getMyBookings(userId: string, page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;
    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: { studentId: userId },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          lesson: true,
          teacher: {
            include: {
              user: { select: { firstName: true, lastName: true, avatarUrl: true } },
            },
          },
        },
      }),
      this.prisma.booking.count({ where: { studentId: userId } }),
    ]);
    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async getTeacherSchedule(teacherUserId: string, page: number, pageSize: number) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId: teacherUserId },
    });
    if (!teacher) throw new NotFoundException('Teacher profile not found');

    const skip = (page - 1) * pageSize;
    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: { teacherId: teacher.id },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          lesson: true,
          student: {
            select: { id: true, firstName: true, lastName: true, avatarUrl: true },
          },
        },
      }),
      this.prisma.booking.count({ where: { teacherId: teacher.id } }),
    ]);
    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async getUpcomingLessons(userId: string) {
    return this.prisma.lesson.findMany({
      where: {
        bookings: { some: { studentId: userId } },
        status: 'SCHEDULED',
        scheduledAt: { gte: new Date() },
      },
      orderBy: { scheduledAt: 'asc' },
      take: 5,
      include: {
        teacher: {
          include: {
            user: { select: { firstName: true, lastName: true, avatarUrl: true } },
          },
        },
      },
    });
  }
}

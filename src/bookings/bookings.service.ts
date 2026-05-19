import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DailyService } from '../daily/daily.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly daily: DailyService,
  ) {}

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

    // Check teacher has no conflict
    const teacherConflict = await this.prisma.lesson.findFirst({
      where: {
        teacherId: dto.teacherId,
        status: { in: ['SCHEDULED', 'LIVE'] },
        scheduledAt: {
          gte: new Date(scheduledAt.getTime() - 60 * 60 * 1000),
          lte: new Date(scheduledAt.getTime() + 60 * 60 * 1000),
        },
      },
    });
    if (teacherConflict)
      throw new BadRequestException('Teacher is not available at this time');

    // Check student doesn't already have a booking at this time
    const studentConflict = await this.prisma.booking.findFirst({
      where: {
        studentId: studentUserId,
        status: { not: 'CANCELLED' },
        lesson: {
          scheduledAt: {
            gte: new Date(scheduledAt.getTime() - 60 * 60 * 1000),
            lte: new Date(scheduledAt.getTime() + 60 * 60 * 1000),
          },
          status: { in: ['SCHEDULED', 'LIVE'] },
        },
      },
    });
    if (studentConflict)
      throw new BadRequestException('You already have a lesson booked at this time');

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

      const roomUrl = await this.daily.createRoom(lesson.id, scheduledAt, dto.durationMin ?? 50);
      await tx.lesson.update({
        where: { id: lesson.id },
        data: { roomUrl },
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

    const hoursUntil = (booking.lesson.scheduledAt.getTime() - Date.now()) / 3_600_000;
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

      await tx.teacherProfile.update({
        where: { id: booking.teacherId },
        data: { totalStudents: { increment: 1 } },
      });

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
        where: { teacherId: teacher.id, status: { not: 'CANCELLED' } },
        skip,
        take: pageSize,
        orderBy: { lesson: { scheduledAt: 'asc' } },
        include: {
          lesson: true,
          student: {
            select: { id: true, firstName: true, lastName: true, avatarUrl: true },
          },
        },
      }),
      this.prisma.booking.count({ where: { teacherId: teacher.id, status: { not: 'CANCELLED' } } }),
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

  async joinLesson(lessonId: string, userId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        teacher: { include: { user: true } },
        bookings: { include: { student: true } },
      },
    });
    if (!lesson) throw new NotFoundException('Lesson not found');

    const isTeacher = lesson.teacher.userId === userId;
    const isStudent = lesson.bookings.some(b => b.studentId === userId);
    if (!isTeacher && !isStudent)
      throw new ForbiddenException('Not authorized to join this lesson');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const userName = `${user.firstName} ${user.lastName}`;
    const roomName = `omniskill-${lessonId}`;

    const token = await this.daily.createToken(roomName, userName, isTeacher);

    if (isTeacher && lesson.status === 'SCHEDULED') {
      await this.prisma.lesson.update({
        where: { id: lessonId },
        data: { status: 'LIVE' },
      });
    }

    return {
      roomUrl: lesson.roomUrl,
      token,
      isTeacher,
      lesson: {
        id: lesson.id,
        title: lesson.title,
        scheduledAt: lesson.scheduledAt,
        durationMin: lesson.durationMin,
      },
    };
  }
}
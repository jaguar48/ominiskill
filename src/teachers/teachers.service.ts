import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { BaseService } from '../common/abstract/base.service';
import { TeachersRepository } from './teachers.repository';
import { PrismaService } from '../prisma/prisma.service';
import { TeacherProfile, CourseCategory } from '@prisma/client';
import { CreateTeacherProfileDto } from './dto/create-teacher-profile.dto';
import { UpdateTeacherProfileDto } from './dto/update-teacher-profile.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';

@Injectable()
export class TeachersService extends BaseService<TeacherProfile, TeachersRepository> {
  constructor(
    private readonly teachersRepo: TeachersRepository,
    private readonly prisma: PrismaService,
  ) {
    super(teachersRepo);
  }

  async listTeachers(page: number, pageSize: number, category?: CourseCategory) {
    return this.teachersRepo.findAllPublic(page, pageSize, category);
  }

  async getTeacher(id: string) {
    const teacher = await this.teachersRepo.findByIdPublic(id);
    if (!teacher) throw new NotFoundException('Teacher not found');
    return teacher;
  }

  async getMyProfile(userId: string) {
    const profile = await this.teachersRepo.findByUserId(userId);
    if (!profile) throw new NotFoundException('Teacher profile not found');
    return profile;
  }

  async createProfile(userId: string, dto: CreateTeacherProfileDto) {
    const existing = await this.prisma.teacherProfile.findUnique({
      where: { userId },
    });
    if (existing) throw new ConflictException('Teacher profile already exists');

    await this.prisma.user.update({
      where: { id: userId },
      data: { role: 'TEACHER' },
    });

    return this.prisma.teacherProfile.create({
      data: { userId, ...dto },
    });
  }

  async updateProfile(userId: string, dto: UpdateTeacherProfileDto) {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
    });
    if (!profile) throw new NotFoundException('Teacher profile not found');

    return this.prisma.teacherProfile.update({
      where: { userId },
      data: dto,
    });
  }

  async setAvailability(userId: string, dto: UpdateAvailabilityDto) {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
    });
    if (!profile) throw new NotFoundException('Teacher profile not found');

    return this.prisma.teacherProfile.update({
      where: { userId },
      data: { availability: dto.availability },
      select: { id: true, availability: true, updatedAt: true },
    });
  }

  async getEarnings(userId: string) {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
    });
    if (!profile) throw new NotFoundException('Teacher profile not found');

    const completedBookings = await this.prisma.booking.count({
      where: { teacherId: profile.id, status: 'COMPLETED' },
    });

    const upcomingLessons = await this.prisma.lesson.count({
      where: {
        teacherId: profile.id,
        status: 'SCHEDULED',
        scheduledAt: { gte: new Date() },
      },
    });

    return {
      hourlyRateUsd: profile.hourlyRateUsd,
      completedLessons: completedBookings,
      estimatedEarnings: Number(profile.hourlyRateUsd) * completedBookings,
      upcomingLessons,
      totalStudents: profile.totalStudents,
      rating: profile.rating,
      totalReviews: profile.totalReviews,
    };
  }

  async getMyStudents(userId: string, page: number, pageSize: number) {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
    });
    if (!profile) throw new NotFoundException('Teacher profile not found');

    const skip = (page - 1) * pageSize;

    const bookings = await this.prisma.booking.findMany({
      where: { teacherId: profile.id },
      select: { studentId: true },
      distinct: ['studentId'],
    });

    const studentIds = bookings.map((b) => b.studentId);

    const [students, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: studentIds } },
        skip,
        take: pageSize,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
          ageGroup: true,
          gamification: { select: { xp: true, level: true, streak: true } },
          studentProfile: { select: { englishLevel: true } },
        },
      }),
      this.prisma.user.count({ where: { id: { in: studentIds } } }),
    ]);

    const totalPages = Math.ceil(total / pageSize);
    return {
      data: students,
      meta: { total, page, pageSize, totalPages },
    };
  }

  async getStudentDetail(teacherUserId: string, studentId: string) {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId: teacherUserId },
    });
    if (!profile) throw new NotFoundException('Teacher profile not found');

    const bookings = await this.prisma.booking.findMany({
      where: { teacherId: profile.id, studentId },
      orderBy: { createdAt: 'desc' },
      include: {
        lesson: { select: { title: true, scheduledAt: true, durationMin: true, status: true } },
      },
    });

    const student = await this.prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        avatarUrl: true,
        createdAt: true,
        studentProfile: { select: { englishLevel: true, learningGoal: true } },
        gamification: { select: { xp: true, level: true, streak: true } },
        subscription: { select: { plan: true } },
      },
    });

    const completed = bookings.filter((b) => b.status === 'COMPLETED').length;
    const upcoming  = bookings.filter((b) => b.status === 'CONFIRMED').length;

    return {
      student,
      stats: {
        totalLessons: bookings.length,
        completedLessons: completed,
        upcomingLessons: upcoming,
        cancelledLessons: bookings.filter((b) => b.status === 'CANCELLED').length,
      },
      recentLessons: bookings.slice(0, 5).map((b) => ({
        id: b.id,
        title: b.lesson?.title || '1-on-1 Lesson',
        scheduledAt: b.lesson?.scheduledAt,
        status: b.status,
        durationMin: b.lesson?.durationMin || 50,
      })),
    };
  }
}
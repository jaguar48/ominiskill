import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { BaseService } from '../common/abstract/base.service';
import { CoursesRepository } from './courses.repository';
import { PrismaService } from '../prisma/prisma.service';
import { Course, CourseCategory, AgeGroup } from '@prisma/client';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateContentDto } from './dto/create-content.dto';
import { CompleteContentDto } from './dto/complete-content.dto';

@Injectable()
export class CoursesService extends BaseService<Course, CoursesRepository> {
  constructor(
    private readonly coursesRepo: CoursesRepository,
    private readonly prisma: PrismaService,
  ) {
    super(coursesRepo);
  }

  async catalogue(
    page: number,
    pageSize: number,
    category?: CourseCategory,
    ageGroup?: AgeGroup,
    search?: string,
  ) {
    return this.coursesRepo.findPublished(page, pageSize, category, ageGroup, search);
  }

  async getCourse(id: string) {
    const course = await this.coursesRepo.findWithCurriculum(id);
    if (!course || !course.isPublished)
      throw new NotFoundException('Course not found');
    return course;
  }

  async createCourse(userId: string, dto: CreateCourseDto) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
    });
    if (!teacher) throw new NotFoundException('Teacher profile required to create a course');

    return this.prisma.course.create({
      data: { ...dto, teacherId: teacher.id },
    });
  }

  async publishCourse(courseId: string, userId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { teacher: true },
    });
    if (!course) throw new NotFoundException('Course not found');
    if (course.teacher?.userId !== userId)
      throw new ForbiddenException('You can only publish your own courses');

    return this.prisma.course.update({
      where: { id: courseId },
      data: { isPublished: true },
    });
  }

  async addModule(courseId: string, userId: string, dto: CreateModuleDto) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { teacher: true },
    });
    if (!course) throw new NotFoundException('Course not found');
    if (course.teacher?.userId !== userId)
      throw new ForbiddenException('Not your course');

    return this.prisma.courseModule.create({
      data: { courseId, ...dto },
    });
  }

  async addContent(moduleId: string, dto: CreateContentDto) {
    const module = await this.prisma.courseModule.findUnique({
      where: { id: moduleId },
    });
    if (!module) throw new NotFoundException('Module not found');

    return this.prisma.courseContent.create({
      data: { moduleId, ...dto },
    });
  }

  async enroll(userId: string, courseId: string) {
    const student = await this.prisma.studentProfile.findUnique({
      where: { userId },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course || !course.isPublished)
      throw new NotFoundException('Course not found');

    const existing = await this.prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId: student.id, courseId } },
    });
    if (existing) throw new ConflictException('Already enrolled in this course');

    const enrollment = await this.prisma.enrollment.create({
      data: { studentId: student.id, courseId },
      include: { course: { select: { title: true, category: true } } },
    });

    // Award XP for enrolling
    await this.prisma.gamification.update({
      where: { userId },
      data: { xp: { increment: 10 } },
    });

    return enrollment;
  }

  async getMyEnrollments(userId: string) {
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
                _count: { select: { enrollments: true } },
              },
            },
          },
          orderBy: { enrolledAt: 'desc' },
        },
        progress: true,
      },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    // Attach progress percentage to each enrollment
    const result = student.enrollments.map((enrollment) => {
      const allContents = enrollment.course.modules.flatMap((m) => m.contents);
      const completedCount = student.progress.filter(
        (p) => p.completed && allContents.some((c) => c.id === p.contentId),
      ).length;
      const progressPercent =
        allContents.length > 0
          ? Math.round((completedCount / allContents.length) * 100)
          : 0;

      return { ...enrollment, progressPercent, completedContents: completedCount, totalContents: allContents.length };
    });

    return result;
  }

  async completeContent(userId: string, contentId: string, dto: CompleteContentDto) {
    const student = await this.prisma.studentProfile.findUnique({
      where: { userId },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    const content = await this.prisma.courseContent.findUnique({
      where: { id: contentId },
    });
    if (!content) throw new NotFoundException('Content not found');

    const progress = await this.prisma.lessonProgress.upsert({
      where: { studentId_contentId: { studentId: student.id, contentId } },
      update: { completed: true, score: dto.score, completedAt: new Date() },
      create: {
        studentId: student.id,
        contentId,
        completed: true,
        score: dto.score,
        completedAt: new Date(),
      },
    });

    // Award XP: 20 for content, 50 for quiz with score >= 80
    const xpAmount =
      content.type === 'QUIZ' && dto.score >= 80 ? 50 : 20;

    await this.prisma.gamification.update({
      where: { userId },
      data: {
        xp: { increment: xpAmount },
        lastActiveAt: new Date(),
      },
    });

    return { ...progress, xpAwarded: xpAmount };
  }
}

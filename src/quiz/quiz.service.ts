import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SubmitQuizDto } from './dto/submit-quiz.dto';

/**
 * QuizService — evaluates quiz submissions and records attempts.
 *
 * Quiz body format stored in CourseContent.body:
 * {
 *   questions: [
 *     {
 *       question: "What is...?",
 *       options: ["A", "B", "C", "D"],
 *       correctIndex: 2,        // index of correct option
 *       explanation: "Because..."
 *     }
 *   ],
 *   passingScore: 70            // percentage to pass
 * }
 */
@Injectable()
export class QuizService {
  constructor(private readonly prisma: PrismaService) {}

  async getQuiz(contentId: string) {
    const content = await this.prisma.courseContent.findUnique({
      where: { id: contentId },
      include: { module: { include: { course: { select: { title: true } } } } },
    });
    if (!content) throw new NotFoundException('Quiz not found');
    if (content.type !== 'QUIZ') throw new BadRequestException('This content is not a quiz');

    const body = content.body as any;

    // Return quiz without correct answers (strip correctIndex)
    return {
      id: content.id,
      title: content.title,
      courseTitle: content.module.course.title,
      passingScore: body?.passingScore ?? 70,
      questions: (body?.questions || []).map((q: any, i: number) => ({
        index: i,
        question: q.question,
        options: q.options,
        // Never send correctIndex to client
      })),
    };
  }

  async submitQuiz(userId: string, dto: SubmitQuizDto) {
    const content = await this.prisma.courseContent.findUnique({
      where: { id: dto.contentId },
    });
    if (!content) throw new NotFoundException('Quiz not found');
    if (content.type !== 'QUIZ') throw new BadRequestException('Not a quiz');

    const body = content.body as any;
    const questions = body?.questions || [];
    const passingScore = body?.passingScore ?? 70;

    if (dto.answers.length !== questions.length) {
      throw new BadRequestException(
        `Expected ${questions.length} answers, got ${dto.answers.length}`,
      );
    }

    // Score the attempt
    let correct = 0;
    const results = questions.map((q: any, i: number) => {
      const isCorrect = dto.answers[i] === q.correctIndex;
      if (isCorrect) correct++;
      return {
        question: q.question,
        yourAnswer: q.options[dto.answers[i]] ?? dto.answers[i],
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        isCorrect,
      };
    });

    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= passingScore;

    // Save attempt
    const attempt = await this.prisma.quizAttempt.create({
      data: {
        userId,
        contentId: dto.contentId,
        answers: dto.answers,
        score,
        passed,
        timeTaken: dto.timeTaken,
      },
    });

    // Update lesson progress
    const student = await this.prisma.studentProfile.findUnique({ where: { userId } });
    if (student) {
      await this.prisma.lessonProgress.upsert({
        where: { studentId_contentId: { studentId: student.id, contentId: dto.contentId } },
        update: { completed: passed, score, completedAt: passed ? new Date() : null },
        create: {
          studentId: student.id,
          contentId: dto.contentId,
          completed: passed,
          score,
          completedAt: passed ? new Date() : null,
        },
      });

      // Award XP: 30 for passing, 10 for attempting
      const xpAmount = passed ? (score >= 90 ? 50 : 30) : 10;
      await this.prisma.gamification.update({
        where: { userId },
        data: { xp: { increment: xpAmount }, lastActiveAt: new Date() },
      });
    }

    return {
      attemptId: attempt.id,
      score,
      passed,
      passingScore,
      correct,
      total: questions.length,
      xpAwarded: passed ? (score >= 90 ? 50 : 30) : 10,
      results,
    };
  }

  async getMyAttempts(userId: string, contentId?: string) {
    return this.prisma.quizAttempt.findMany({
      where: {
        userId,
        ...(contentId ? { contentId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        content: { select: { title: true, module: { select: { course: { select: { title: true } } } } } },
      },
    });
  }

  async getLeaderboard(contentId: string) {
    return this.prisma.quizAttempt.findMany({
      where: { contentId, passed: true },
      orderBy: [{ score: 'desc' }, { timeTaken: 'asc' }],
      take: 20,
      include: {
        user: { select: { firstName: true, lastName: true, avatarUrl: true } },
      },
    });
  }
}

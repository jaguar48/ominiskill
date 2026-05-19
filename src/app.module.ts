import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import appConfig from './config/app.config';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { StudentsModule } from './students/students.module';
import { TeachersModule } from './teachers/teachers.module';
import { CoursesModule } from './courses/courses.module';
import { BookingsModule } from './bookings/bookings.module';
import { GamificationModule } from './gamification/gamification.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReviewsModule } from './reviews/reviews.module';
import { CertificatesModule } from './certificates/certificates.module';
import { AdminModule } from './admin/admin.module';
import { SendbirdModule } from './sendbird/sendbird.module';
import { LessonGatewayModule } from './lesson-gateway/lesson.gateway.module';
import { TeacherVerificationModule } from './teacher-verification/teacher-verification.module';
import { UploadModule } from './upload/upload.module';
import { MaterialsModule } from './materials/materials.module';
import { QuizModule } from './quiz/quiz.module';
import { EarningsModule } from './earnings/earnings.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [appConfig], envFilePath: '.env' }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 5 },
      { name: 'long',  ttl: 60000, limit: 100 },
    ]),
    PrismaModule,
    MailModule,
    AuthModule,
    UsersModule,
    StudentsModule,
    TeachersModule,
    CoursesModule,
    BookingsModule,
    GamificationModule,
    NotificationsModule,
    ReviewsModule,
    CertificatesModule,
    AdminModule,
    SendbirdModule,
    TeacherVerificationModule,
    LessonGatewayModule,
    UploadModule,
    MaterialsModule,
    QuizModule,
    EarningsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
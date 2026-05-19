import { Module } from '@nestjs/common';
import { TeacherVerificationController } from './teacher-verification.controller';
import { TeacherVerificationService } from './teacher-verification.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TeacherVerificationController],
  providers: [TeacherVerificationService],
  exports: [TeacherVerificationService],
})
export class TeacherVerificationModule {}
import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { StudentsService } from './students.service';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('students')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'students', version: '1' })
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get('me/dashboard')
  @ApiOperation({ summary: 'Student dashboard — all summary data' })
  dashboard(@CurrentUser('id') userId: string) {
    return this.studentsService.getDashboard(userId);
  }

  @Get('me/progress')
  @ApiOperation({ summary: 'Detailed course progress across all enrollments' })
  progress(@CurrentUser('id') userId: string) {
    return this.studentsService.getProgress(userId);
  }

  @Get('me/schedule')
  @ApiOperation({ summary: 'Upcoming and past lesson schedule' })
  schedule(@CurrentUser('id') userId: string) {
    return this.studentsService.getSchedule(userId);
  }

  @Patch('me/profile')
  @ApiOperation({ summary: 'Update English level and learning goal' })
  updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateStudentProfileDto,
  ) {
    return this.studentsService.updateStudentProfile(userId, dto);
  }
}

import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { TeacherVerificationService } from './teacher-verification.service';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { VerificationStatus } from '@prisma/client';

@ApiTags('Teacher Verification')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('teacher-verification')
export class TeacherVerificationController {
  constructor(private readonly svc: TeacherVerificationService) {}

  // ── Teacher routes ────────────────────────────────────────

  @Post('submit')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: 'Submit or update KYC application' })
  submit(@Request() req, @Body() dto: SubmitVerificationDto) {
    return this.svc.submit(req.user.id, dto);
  }

  @Get('my-status')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: 'Get own verification status' })
  myStatus(@Request() req) {
    return this.svc.getMyStatus(req.user.id);
  }

  // ── Admin routes ──────────────────────────────────────────

  @Get('admin/list')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[Admin] List all verification applications' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'status', enum: VerificationStatus, required: false })
  listAll(
    @Query('page') page?: number,
    @Query('status') status?: VerificationStatus,
  ) {
    return this.svc.listAll(page || 1, status);
  }

  @Get('admin/:teacherProfileId')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[Admin] Get one verification application' })
  getOne(@Param('teacherProfileId') id: string) {
    return this.svc.getOne(id);
  }

  @Patch('admin/:teacherProfileId/review')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[Admin] Approve, reject, or mark under review' })
  review(
    @Param('teacherProfileId') id: string,
    @Request() req,
    @Body() dto: ReviewVerificationDto,
  ) {
    return this.svc.review(id, req.user.id, dto);
  }
}
import { Controller, Get, Patch, Param, Query, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class ChangeRoleDto {
  @ApiProperty({ enum: Role }) @IsString() role: string;
}

@ApiTags('admin')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ── Dashboard ──────────────────────────────────────────────────────────────

  @Get('dashboard')
  @ApiOperation({ summary: 'Platform dashboard stats' })
  dashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Platform analytics' })
  analytics() {
    return this.adminService.getAnalytics();
  }

  // ── Users ──────────────────────────────────────────────────────────────────

  @Get('users')
  @ApiOperation({ summary: 'List all users' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'role', required: false, enum: Role })
  listUsers(
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 20,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return this.adminService.listUsers(+page, +pageSize, search, role);
  }

  @Patch('users/:id/toggle-active')
  @ApiOperation({ summary: 'Ban / unban a user' })
  toggleUserActive(@Param('id') id: string) {
    return this.adminService.toggleUserActive(id);
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Change user role' })
  changeRole(@Param('id') id: string, @Body() dto: ChangeRoleDto) {
    return this.adminService.changeUserRole(id, dto.role);
  }

  // ── Teachers ───────────────────────────────────────────────────────────────

  @Get('teachers')
  @ApiOperation({ summary: 'List all teacher profiles' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'search', required: false })
  listTeachers(
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 20,
    @Query('search') search?: string,
  ) {
    return this.adminService.listTeachers(+page, +pageSize, search);
  }

  @Patch('teachers/:id/verify')
  @ApiOperation({ summary: 'Verify a teacher profile' })
  verifyTeacher(@Param('id') id: string) {
    return this.adminService.verifyTeacher(id);
  }

  @Patch('teachers/:id/unverify')
  @ApiOperation({ summary: 'Revoke teacher verification' })
  unverifyTeacher(@Param('id') id: string) {
    return this.adminService.unverifyTeacher(id);
  }

  // ── Courses ────────────────────────────────────────────────────────────────

  @Get('courses')
  @ApiOperation({ summary: 'List all courses' })
  listCourses(@Query('page') page = 1, @Query('pageSize') pageSize = 20) {
    return this.adminService.listCourses(+page, +pageSize);
  }

  @Patch('courses/:id/toggle-published')
  @ApiOperation({ summary: 'Publish / unpublish a course' })
  toggleCourse(@Param('id') id: string) {
    return this.adminService.toggleCoursePublished(id);
  }
}

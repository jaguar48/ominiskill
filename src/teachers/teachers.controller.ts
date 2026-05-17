import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { TeachersService } from './teachers.service';
import { CreateTeacherProfileDto } from './dto/create-teacher-profile.dto';
import { UpdateTeacherProfileDto } from './dto/update-teacher-profile.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { CourseCategory } from '@prisma/client';

@ApiTags('teachers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'teachers', version: '1' })
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse teacher catalogue (public)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'category', required: false, enum: CourseCategory })
  list(
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 20,
    @Query('category') category?: CourseCategory,
  ) {
    return this.teachersService.listTeachers(+page, +pageSize, category);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get teacher public profile' })
  getOne(@Param('id') id: string) {
    return this.teachersService.getTeacher(id);
  }

  @ApiBearerAuth('access-token')
  @Get('me/profile')
  @ApiOperation({ summary: 'Get my teacher profile' })
  getMyProfile(@CurrentUser('id') userId: string) {
    return this.teachersService.getMyProfile(userId);
  }

  @ApiBearerAuth('access-token')
  @Get('me/earnings')
  @ApiOperation({ summary: 'Get my earnings summary' })
  getEarnings(@CurrentUser('id') userId: string) {
    return this.teachersService.getEarnings(userId);
  }

  @ApiBearerAuth('access-token')
  @Get('me/students')
  @ApiOperation({ summary: 'Get my students' })
  getMyStudents(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 20,
  ) {
    return this.teachersService.getMyStudents(userId, +page, +pageSize);
  }

  @ApiBearerAuth('access-token')
  @Post('me/profile')
  @ApiOperation({ summary: 'Create teacher profile' })
  createProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateTeacherProfileDto,
  ) {
    return this.teachersService.createProfile(userId, dto);
  }

  @ApiBearerAuth('access-token')
  @Patch('me/profile')
  @ApiOperation({ summary: 'Update teacher profile' })
  updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateTeacherProfileDto,
  ) {
    return this.teachersService.updateProfile(userId, dto);
  }

  @ApiBearerAuth('access-token')
  @Patch('me/availability')
  @ApiOperation({ summary: 'Update weekly availability slots' })
  setAvailability(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.teachersService.setAvailability(userId, dto);
  }

  @Get('me/students/:studentId')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: 'Get detailed info about a specific student' })
  getStudentDetail(
    @CurrentUser('id') userId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.teachersService.getStudentDetail(userId, studentId);
  }
}
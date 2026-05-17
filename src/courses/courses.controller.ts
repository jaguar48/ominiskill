import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateContentDto } from './dto/create-content.dto';
import { CompleteContentDto } from './dto/complete-content.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { CourseCategory, AgeGroup } from '@prisma/client';

@ApiTags('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'courses', version: '1' })
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse course catalogue (public)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  @ApiQuery({ name: 'category', required: false, enum: CourseCategory })
  @ApiQuery({ name: 'ageGroup', required: false, enum: AgeGroup })
  @ApiQuery({ name: 'search', required: false })
  catalogue(
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 20,
    @Query('category') category?: CourseCategory,
    @Query('ageGroup') ageGroup?: AgeGroup,
    @Query('search') search?: string,
  ) {
    return this.coursesService.catalogue(+page, +pageSize, category, ageGroup, search);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get course detail with full curriculum' })
  getCourse(@Param('id') id: string) {
    return this.coursesService.getCourse(id);
  }

  @ApiBearerAuth('access-token')
  @Post()
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: '[Teacher] Create a new course' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateCourseDto) {
    return this.coursesService.createCourse(userId, dto);
  }

  @ApiBearerAuth('access-token')
  @Patch(':id/publish')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: '[Teacher] Publish a course' })
  publish(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.coursesService.publishCourse(id, userId);
  }

  @ApiBearerAuth('access-token')
  @Post(':id/modules')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: '[Teacher] Add module to course' })
  addModule(
    @Param('id') courseId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateModuleDto,
  ) {
    return this.coursesService.addModule(courseId, userId, dto);
  }

  @ApiBearerAuth('access-token')
  @Post('modules/:moduleId/content')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: '[Teacher] Add content to module' })
  addContent(@Param('moduleId') moduleId: string, @Body() dto: CreateContentDto) {
    return this.coursesService.addContent(moduleId, dto);
  }

  @ApiBearerAuth('access-token')
  @Post(':id/enroll')
  @ApiOperation({ summary: 'Enroll in a course' })
  enroll(@CurrentUser('id') userId: string, @Param('id') courseId: string) {
    return this.coursesService.enroll(userId, courseId);
  }

  @ApiBearerAuth('access-token')
  @Get('me/enrollments')
  @ApiOperation({ summary: 'Get my enrolled courses with progress' })
  myEnrollments(@CurrentUser('id') userId: string) {
    return this.coursesService.getMyEnrollments(userId);
  }

  @ApiBearerAuth('access-token')
  @Post('content/:contentId/complete')
  @ApiOperation({ summary: 'Mark content as completed (awards XP)' })
  completeContent(
    @CurrentUser('id') userId: string,
    @Param('contentId') contentId: string,
    @Body() dto: CompleteContentDto,
  ) {
    return this.coursesService.completeContent(userId, contentId, dto);
  }
}

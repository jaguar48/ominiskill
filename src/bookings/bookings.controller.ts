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
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@ApiTags('bookings')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'bookings', version: '1' })
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @ApiOperation({ summary: 'Book a lesson with a teacher' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateBookingDto) {
    return this.bookingsService.createBooking(userId, dto);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel booking (min 12h before lesson)' })
  cancel(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookingsService.cancelBooking(id, userId, dto);
  }

  @Patch(':id/complete')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: '[Teacher] Mark booking as completed' })
  complete(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.bookingsService.completeBooking(id, userId);
  }

  @Get('me')
  @ApiOperation({ summary: 'My bookings (student)' })
  myBookings(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 10,
  ) {
    return this.bookingsService.getMyBookings(userId, +page, +pageSize);
  }

  @Get('me/upcoming')
  @ApiOperation({ summary: 'My upcoming lessons' })
  upcomingLessons(@CurrentUser('id') userId: string) {
    return this.bookingsService.getUpcomingLessons(userId);
  }

  @Get('teacher/schedule')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: '[Teacher] My full schedule' })
  teacherSchedule(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 20,
  ) {
    return this.bookingsService.getTeacherSchedule(userId, +page, +pageSize);
  }

  @Get('lessons/:lessonId/join')
  @ApiOperation({ summary: 'Get Daily.co room URL + token to join a lesson' })
  joinLesson(
    @Param('lessonId') lessonId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.bookingsService.joinLesson(lessonId, userId);
  }
}
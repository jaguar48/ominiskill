import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('reviews')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'reviews', version: '1' })
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Submit a teacher review (after completed lesson)' })
  create(@CurrentUser('id') authorId: string, @Body() dto: CreateReviewDto) {
    return this.reviewsService.createReview(authorId, dto);
  }

  @Public()
  @Get('teacher/:teacherId')
  @ApiOperation({ summary: 'Get reviews for a teacher (public)' })
  getTeacherReviews(
    @Param('teacherId') teacherId: string,
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 10,
  ) {
    return this.reviewsService.getTeacherReviews(teacherId, +page, +pageSize);
  }
}

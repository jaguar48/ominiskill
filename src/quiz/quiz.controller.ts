import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { QuizService } from './quiz.service';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('quiz')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'quiz', version: '1' })
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @Get(':contentId')
  @ApiOperation({ summary: 'Get quiz questions (without answers)' })
  getQuiz(@Param('contentId') contentId: string) {
    return this.quizService.getQuiz(contentId);
  }

  @Post('submit')
  @ApiOperation({ summary: 'Submit quiz answers — returns score + detailed results' })
  submit(@CurrentUser('id') userId: string, @Body() dto: SubmitQuizDto) {
    return this.quizService.submitQuiz(userId, dto);
  }

  @Get('me/attempts')
  @ApiOperation({ summary: 'My quiz attempt history' })
  myAttempts(@CurrentUser('id') userId: string, @Query('contentId') contentId?: string) {
    return this.quizService.getMyAttempts(userId, contentId);
  }

  @Get(':contentId/leaderboard')
  @ApiOperation({ summary: 'Quiz leaderboard — top scores for a quiz' })
  leaderboard(@Param('contentId') contentId: string) {
    return this.quizService.getLeaderboard(contentId);
  }
}

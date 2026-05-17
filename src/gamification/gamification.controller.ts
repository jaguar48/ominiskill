import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { GamificationService } from './gamification.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('gamification')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'gamification', version: '1' })
export class GamificationController {
  constructor(private readonly gamificationService: GamificationService) {}

  @Get('me')
  @ApiOperation({ summary: 'My XP, level, streak, badges and rank' })
  myStats(@CurrentUser('id') userId: string) {
    return this.gamificationService.getMyStats(userId);
  }

  @Post('me/streak')
  @ApiOperation({ summary: 'Record daily activity — updates streak' })
  updateStreak(@CurrentUser('id') userId: string) {
    return this.gamificationService.updateStreak(userId);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Top students leaderboard' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  leaderboard(@Query('limit') limit = 20) {
    return this.gamificationService.getLeaderboard(+limit);
  }

  @Get('badges')
  @ApiOperation({ summary: 'All available badges' })
  badges() {
    return this.gamificationService.getAllBadges();
  }
}

import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SendbirdService } from './sendbird.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class OpenChannelDto {
  @ApiProperty({ description: 'TeacherProfile userId' })
  @IsString()
  teacherUserId: string;

  @ApiProperty()
  @IsString()
  channelName: string;
}

@ApiTags('chat')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'chat', version: '1' })
export class SendbirdController {
  constructor(private readonly sendbirdService: SendbirdService) {}

  @Get('token')
  @ApiOperation({ summary: 'Get Sendbird session token for current user' })
  getToken(@CurrentUser('id') userId: string) {
    return this.sendbirdService.getUserToken(userId);
  }

  @Get('channels')
  @ApiOperation({ summary: 'Get my chat channels' })
  myChannels(@CurrentUser('id') userId: string) {
    return this.sendbirdService.getMyChannels(userId);
  }

  @Post('channels')
  @ApiOperation({ summary: 'Open or get a 1-on-1 channel with a teacher' })
  openChannel(@CurrentUser('id') userId: string, @Body() dto: OpenChannelDto) {
    return this.sendbirdService.getOrCreateChannel(
      userId,
      dto.teacherUserId,
      dto.channelName,
    );
  }

  @Get('channels/:channelUrl/messages')
  @ApiOperation({ summary: 'Get messages in a channel' })
  getMessages(@Param('channelUrl') channelUrl: string) {
    return this.sendbirdService.getChannelMessages(channelUrl);
  }
}

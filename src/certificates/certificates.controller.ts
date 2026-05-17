import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CertificatesService } from './certificates.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class IssueCertDto {
  @ApiProperty() @IsString() userId: string;
  @ApiProperty() @IsString() courseTitle: string;
}

@ApiTags('certificates')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'certificates', version: '1' })
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get my certificates' })
  mine(@CurrentUser('id') userId: string) {
    return this.certificatesService.getMyCertificates(userId);
  }

  @Public()
  @Get('verify/:code')
  @ApiOperation({ summary: 'Verify a certificate by code (public)' })
  verify(@Param('code') code: string) {
    return this.certificatesService.verify(code);
  }

  @Post()
  @ApiBearerAuth('access-token')
  @Roles(Role.ADMIN, Role.TEACHER)
  @ApiOperation({ summary: '[Admin/Teacher] Issue a certificate' })
  issue(@Body() dto: IssueCertDto) {
    return this.certificatesService.issue(dto.userId, dto.courseTitle);
  }
}

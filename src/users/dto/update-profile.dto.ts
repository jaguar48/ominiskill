import { IsString, IsOptional, IsUrl, IsEnum, MinLength, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AgeGroup } from '@prisma/client';

export class UpdateProfileDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(50)
  firstName?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(50)
  lastName?: string;

  @ApiPropertyOptional() @IsOptional() @IsUrl()
  avatarUrl?: string;

  @ApiPropertyOptional({ enum: AgeGroup }) @IsOptional() @IsEnum(AgeGroup)
  ageGroup?: AgeGroup;

  @ApiPropertyOptional({ example: 'UTC' }) @IsOptional() @IsString()
  timezone?: string;
}

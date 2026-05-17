import {
  IsString,
  IsOptional,
  IsArray,
  IsEnum,
  IsNumber,
  IsUrl,
  Min,
  Max,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CourseCategory } from '@prisma/client';

export class CreateTeacherProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(10)
  bio?: string;

  @ApiProperty({ enum: CourseCategory, isArray: true })
  @IsArray()
  @IsEnum(CourseCategory, { each: true })
  specializations: CourseCategory[];

  @ApiProperty({ example: ['English', 'Russian'] })
  @IsArray()
  @IsString({ each: true })
  languages: string[];

  @ApiProperty({ example: 25 })
  @IsNumber()
  @Min(1)
  @Max(500)
  hourlyRateUsd: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl()
  introVideoUrl?: string;
}

import {
  IsString,
  IsEnum,
  IsInt,
  IsBoolean,
  IsOptional,
  IsUrl,
  MinLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CourseCategory, AgeGroup } from '@prisma/client';

export class CreateCourseDto {
  @ApiProperty() @IsString() @MinLength(3)
  title: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  description?: string;

  @ApiProperty({ enum: CourseCategory }) @IsEnum(CourseCategory)
  category: CourseCategory;

  @ApiProperty({ enum: AgeGroup }) @IsEnum(AgeGroup)
  ageGroup: AgeGroup;

  @ApiProperty({ example: 'B1' }) @IsString()
  level: string;

  @ApiPropertyOptional() @IsOptional() @IsUrl()
  coverUrl?: string;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1)
  durationHours?: number;
}

import { IsString, IsDateString, IsOptional, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({ description: 'TeacherProfile ID' })
  @IsString()
  teacherId: string;

  @ApiProperty({ example: '2026-06-15T10:00:00Z' })
  @IsDateString()
  scheduledAt: string;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @IsInt()
  @Min(15)
  durationMin?: number;

  @ApiPropertyOptional({ description: 'Optional course ID to link lesson to' })
  @IsOptional()
  @IsString()
  courseId?: string;
}

import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateStudentProfileDto {
  @ApiPropertyOptional({ example: 'B2' })
  @IsOptional()
  @IsString()
  englishLevel?: string;

  @ApiPropertyOptional({ example: 'IELTS Band 7' })
  @IsOptional()
  @IsString()
  learningGoal?: string;
}

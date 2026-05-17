import { IsString, IsArray, IsOptional, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubmitQuizDto {
  @ApiProperty({ description: 'CourseContent ID of the quiz' })
  @IsString()
  contentId: string;

  @ApiProperty({
    description: 'Array of answers — each item is the selected option index or answer string',
    example: [0, 2, 1, 3],
  })
  @IsArray()
  answers: any[];

  @ApiPropertyOptional({ description: 'Time taken in seconds' })
  @IsOptional()
  @IsInt()
  @Min(0)
  timeTaken?: number;
}

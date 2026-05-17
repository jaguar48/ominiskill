import { IsString, IsOptional, IsEnum, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum MaterialType {
  PDF       = 'PDF',
  VIDEO     = 'VIDEO',
  AUDIO     = 'AUDIO',
  LINK      = 'LINK',
  WORKSHEET = 'WORKSHEET',
  OTHER     = 'OTHER',
}

export class CreateMaterialDto {
  @ApiProperty()
  @IsString()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: MaterialType })
  @IsEnum(MaterialType)
  type: MaterialType;

  @ApiProperty({ description: 'URL to the file or external link' })
  @IsString()
  url: string;

  @ApiPropertyOptional({ description: 'Course ID if material belongs to a course' })
  @IsOptional()
  @IsString()
  courseId?: string;
}

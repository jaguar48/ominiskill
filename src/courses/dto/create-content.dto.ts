import { IsString, IsEnum, IsInt, IsOptional, IsBoolean, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContentType } from '@prisma/client';

export class CreateContentDto {
  @ApiProperty() @IsString()
  title: string;

  @ApiProperty({ enum: ContentType }) @IsEnum(ContentType)
  type: ContentType;

  @ApiProperty() @IsInt() @Min(1)
  position: number;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1)
  durationMin?: number;

  @ApiPropertyOptional() @IsOptional()
  body?: any;

  @ApiPropertyOptional() @IsOptional() @IsBoolean()
  isPublished?: boolean;
}

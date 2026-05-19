import { IsString, IsInt, IsOptional, IsArray, Min, Max, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubmitVerificationDto {
  @ApiProperty() @IsString() @MinLength(3)
  fullName: string;

  @ApiProperty() @IsString() @MinLength(30)
  bio: string;

  @ApiProperty() @IsInt() @Min(0) @Max(50)
  teachingExp: number;

  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true })
  certificates?: string[];

  @ApiPropertyOptional() @IsOptional() @IsString()
  governmentId?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  demoVideoUrl?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  qualifications?: string;

  @ApiProperty({ example: ['English', 'Russian'] })
  @IsArray() @IsString({ each: true })
  languages: string[];

  @ApiProperty({ example: ['ENGLISH', 'BUSINESS_ENGLISH'] })
  @IsArray() @IsString({ each: true })
  specializations: string[];
}
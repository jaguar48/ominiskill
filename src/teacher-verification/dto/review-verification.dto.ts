import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ReviewAction {
  APPROVE      = 'APPROVE',
  REJECT       = 'REJECT',
  UNDER_REVIEW = 'UNDER_REVIEW',
}

export class ReviewVerificationDto {
  @ApiProperty({ enum: ReviewAction })
  @IsEnum(ReviewAction)
  action: ReviewAction;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  rejectionReason?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  adminNotes?: string;
}
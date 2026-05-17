import { IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateAvailabilityDto {
  @ApiProperty({
    description: 'Map of weekday to available time slots',
    example: {
      Mon: ['09:00', '10:00', '11:00'],
      Wed: ['14:00', '15:00'],
      Fri: ['09:00', '10:00'],
    },
  })
  @IsObject()
  availability: Record<string, string[]>;
}

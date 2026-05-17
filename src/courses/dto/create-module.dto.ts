import { IsString, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateModuleDto {
  @ApiProperty() @IsString()
  title: string;

  @ApiProperty() @IsInt() @Min(1)
  position: number;
}

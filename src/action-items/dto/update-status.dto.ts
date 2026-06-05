import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateStatusDto {
  @ApiProperty({ example: 'IN_PROGRESS', enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'], description: 'New status for the action item' })
  @IsString({ message: 'Status must be a string' })
  @IsNotEmpty({ message: 'Status is required' })
  @IsIn(['PENDING', 'IN_PROGRESS', 'COMPLETED'], {
    message: 'Status must be one of: PENDING, IN_PROGRESS, COMPLETED',
  })
  status!: string;
}

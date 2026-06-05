import { IsArray, IsEmail, IsIn, IsISO8601, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ActionItemCitationDto {
  @ApiProperty({ example: '00:20', description: 'Transcript timestamp referenced' })
  @IsString()
  @IsNotEmpty()
  timestamp!: string;
}

export class CreateActionItemDto {
  @ApiProperty({ example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'ID of the associated meeting' })
  @IsUUID('all', { message: 'Invalid meeting ID format' })
  @IsNotEmpty({ message: 'Meeting ID is required' })
  meetingId!: string;

  @ApiProperty({ example: 'Prepare release notes', description: 'Description of the task' })
  @IsString({ message: 'Task must be a string' })
  @IsNotEmpty({ message: 'Task description is required' })
  task!: string;

  @ApiProperty({ example: 'alice@example.com', description: 'Email of the assignee' })
  @IsEmail({}, { message: 'Assignee must be a valid email address' })
  @IsNotEmpty({ message: 'Assignee is required' })
  assignee!: string;

  @ApiProperty({ example: '2026-05-25T23:59:59Z', description: 'Due date for the task' })
  @IsISO8601({}, { message: 'Due date must be a valid ISO8601 datetime' })
  @IsNotEmpty({ message: 'Due date is required' })
  dueDate!: string;

  @ApiProperty({
    type: [ActionItemCitationDto],
    required: false,
    description: 'Grounding citations for manually created items',
  })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ActionItemCitationDto)
  citations: ActionItemCitationDto[] = [];
}

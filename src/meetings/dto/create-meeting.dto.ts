import { IsArray, IsEmail, IsISO8601, IsNotEmpty, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class TranscriptSegmentDto {
  @ApiProperty({ example: '00:10', description: 'Timestamp of the dialogue' })
  @IsString({ message: 'Transcript timestamp must be a string' })
  @IsNotEmpty({ message: 'Transcript timestamp is required' })
  timestamp!: string;

  @ApiProperty({ example: 'John', description: 'Speaker name' })
  @IsString({ message: 'Transcript speaker must be a string' })
  @IsNotEmpty({ message: 'Transcript speaker is required' })
  speaker!: string;

  @ApiProperty({ example: 'We should launch next Friday.', description: 'Transcript text segment' })
  @IsString({ message: 'Transcript text must be a string' })
  @IsNotEmpty({ message: 'Transcript text is required' })
  text!: string;
}

export class CreateMeetingDto {
  @ApiProperty({ example: 'Sprint Planning', description: 'Title of the meeting' })
  @IsString({ message: 'Meeting title must be a string' })
  @IsNotEmpty({ message: 'Meeting title is required' })
  title!: string;

  @ApiProperty({ example: ['alice@example.com', 'bob@example.com'], description: 'List of participant emails' })
  @IsArray({ message: 'Participants must be an array' })
  @IsEmail({}, { each: true, message: 'Each participant must be a valid email address' })
  participants!: string[];

  @ApiProperty({ example: '2026-05-20T10:00:00Z', description: 'Date and time of the meeting' })
  @IsISO8601({}, { message: 'Meeting date must be a valid ISO8601 datetime' })
  @IsNotEmpty({ message: 'Meeting date is required' })
  meetingDate!: string;

  @ApiProperty({
    type: [TranscriptSegmentDto],
    description: 'Meeting dialogue transcript list ordered chronologically',
  })
  @IsArray({ message: 'Transcript must be an array' })
  @ValidateNested({ each: true })
  @Type(() => TranscriptSegmentDto)
  transcript!: TranscriptSegmentDto[];
}

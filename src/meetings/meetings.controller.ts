import { Controller, Post, Get, Body, Param, Query, UseGuards, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MeetingsService } from './meetings.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('Meetings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/meetings')
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new meeting with a transcript' })
  @ApiResponse({ status: 201, description: 'Meeting successfully created.' })
  @ApiResponse({ status: 400, description: 'Validation error.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  create(
    @Body() createMeetingDto: CreateMeetingDto,
    @CurrentUser() user: { id: string }
  ) {
    return this.meetingsService.create(createMeetingDto, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific meeting' })
  @ApiResponse({ status: 200, description: 'Meeting details retrieved successfully.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Meeting not found.' })
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: { id: string }
  ) {
    return this.meetingsService.findOne(id, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List meetings with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Records per page (default: 10)' })
  @ApiResponse({ status: 200, description: 'List of meetings retrieved successfully.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findAll(
    @CurrentUser() user: { id: string },
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.meetingsService.findAll(user.id, page, limit);
  }

  @Post(':id/analyze')
  @ApiOperation({ summary: 'Run AI transcript analysis for summary, decisions, and action items' })
  @ApiResponse({ status: 200, description: 'Analysis complete.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Meeting not found.' })
  analyze(
    @Param('id') id: string,
    @CurrentUser() user: { id: string }
  ) {
    return this.meetingsService.analyze(id, user.id);
  }
}

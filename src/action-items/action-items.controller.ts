import { Controller, Post, Patch, Get, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ActionItemsService } from './action-items.service';
import { CreateActionItemDto } from './dto/create-action-item.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('Action Items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/action-items')
export class ActionItemsController {
  constructor(private readonly actionItemsService: ActionItemsService) {}

  @Post()
  @ApiOperation({ summary: 'Manually create a new action item' })
  @ApiResponse({ status: 201, description: 'Action item created.' })
  @ApiResponse({ status: 400, description: 'Validation error.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  create(
    @Body() createActionItemDto: CreateActionItemDto,
    @CurrentUser() user: { id: string }
  ) {
    return this.actionItemsService.create(createActionItemDto, user.id);
  }

  @Get('overdue')
  @ApiOperation({ summary: 'Get all overdue action items for the current user' })
  @ApiResponse({ status: 200, description: 'List of overdue action items.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findOverdue(@CurrentUser() user: { id: string }) {
    return this.actionItemsService.findOverdue(user.id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update status of an action item' })
  @ApiResponse({ status: 200, description: 'Status updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Action item not found.' })
  updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateStatusDto,
    @CurrentUser() user: { id: string }
  ) {
    return this.actionItemsService.updateStatus(id, updateStatusDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List action items with filters (status, assignee email, meetingId)' })
  @ApiQuery({ name: 'status', required: false, type: String, description: 'Filter by status (PENDING, IN_PROGRESS, COMPLETED)' })
  @ApiQuery({ name: 'assignee', required: false, type: String, description: 'Filter by assignee email' })
  @ApiQuery({ name: 'meetingId', required: false, type: String, description: 'Filter by associated meeting ID' })
  @ApiResponse({ status: 200, description: 'List of action items.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findAll(
    @CurrentUser() user: { id: string },
    @Query('status') status?: string,
    @Query('assignee') assignee?: string,
    @Query('meetingId') meetingId?: string,
  ) {
    return this.actionItemsService.findAll(user.id, { status, assignee, meetingId });
  }
}

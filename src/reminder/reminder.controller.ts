import { Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReminderService } from './reminder.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Action Items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/action-items')
export class ReminderController {
  constructor(private readonly reminderService: ReminderService) {}

  @Post('reminders/trigger')
  @ApiOperation({ summary: 'Manually trigger the background overdue action item scanner and notifications' })
  @ApiResponse({ status: 200, description: 'Overdue checks completed, report returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async triggerReminders() {
    return this.reminderService.triggerOverdueCheck();
  }
}

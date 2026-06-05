import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import { ActionItem } from '../action-items/entities/action-item.entity';
import { ReminderHistory } from './entities/reminder-history.entity';
import { IntegrationService } from './integration.service';
import { StructuredLogger } from '../common/logger/structured-logger.service';

@Injectable()
export class ReminderService {
  private readonly logger = new StructuredLogger();

  constructor(
    @InjectRepository(ActionItem)
    private readonly actionItemsRepository: Repository<ActionItem>,
    @InjectRepository(ReminderHistory)
    private readonly reminderHistoryRepository: Repository<ReminderHistory>,
    private readonly integrationService: IntegrationService,
  ) {}

  @Cron('0 * * * *')
  async handleOverdueCron() {
    this.logger.log('Executing hourly overdue action item reminder job.', 'ReminderService');
    const report = await this.triggerOverdueCheck();
    this.logger.log(
      `Cron job finished. Overdue: ${report.overdueCount}, Sent: ${report.sentCount}, Skipped: ${report.skippedCount}, Failed: ${report.failedCount}`,
      'ReminderService'
    );
  }

  async triggerOverdueCheck(): Promise<{
    overdueCount: number;
    sentCount: number;
    skippedCount: number;
    failedCount: number;
    details: Array<{ actionItemId: string; task: string; status: string; error?: string }>;
  }> {
    const now = new Date();
    
    const overdueItems = await this.actionItemsRepository.createQueryBuilder('actionItem')
      .innerJoinAndSelect('actionItem.meeting', 'meeting')
      .where('actionItem.status != :completedStatus', { completedStatus: 'COMPLETED' })
      .andWhere('actionItem.dueDate < :now', { now })
      .getMany();

    const report = {
      overdueCount: overdueItems.length,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      details: [] as Array<{ actionItemId: string; task: string; status: string; error?: string }>,
    };

    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    for (const item of overdueItems) {
      const recentSuccess = await this.reminderHistoryRepository.findOne({
        where: {
          actionItemId: item.id,
          status: 'SUCCESS',
          sentAt: MoreThan(twentyFourHoursAgo),
        },
      });

      if (recentSuccess) {
        report.skippedCount++;
        report.details.push({
          actionItemId: item.id,
          task: item.task,
          status: 'SKIPPED_SPAM_GUARD',
        });
        continue;
      }

      const result = await this.integrationService.sendOverdueReminder(
        item.task,
        item.assignee,
        item.dueDate,
        item.meeting?.title || 'Unknown Meeting'
      );

      const history = this.reminderHistoryRepository.create({
        actionItemId: item.id,
        status: result.success ? 'SUCCESS' : 'FAILED',
        errorDetails: result.errorDetails,
      });

      await this.reminderHistoryRepository.save(history);

      if (result.success) {
        report.sentCount++;
        report.details.push({
          actionItemId: item.id,
          task: item.task,
          status: 'SENT',
        });
      } else {
        report.failedCount++;
        report.details.push({
          actionItemId: item.id,
          task: item.task,
          status: 'FAILED',
          error: result.errorDetails,
        });
      }
    }

    return report;
  }
}

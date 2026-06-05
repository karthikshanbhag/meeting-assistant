import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReminderService } from './reminder.service';
import { ActionItem } from '../action-items/entities/action-item.entity';
import { ReminderHistory } from './entities/reminder-history.entity';
import { IntegrationService } from './integration.service';

describe('ReminderService Overdue Checks', () => {
  let reminderService: ReminderService;
  let actionItemsRepositoryMock: jest.Mocked<Repository<ActionItem>>;
  let reminderHistoryRepositoryMock: jest.Mocked<Repository<ReminderHistory>>;
  let integrationServiceMock: jest.Mocked<IntegrationService>;

  beforeEach(async () => {
    // 1. Set up mocks for typeorm query builder and repositories
    const mockQueryBuilder = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };

    actionItemsRepositoryMock = {
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
      create: jest.fn(),
      save: jest.fn(),
    } as any;

    reminderHistoryRepositoryMock = {
      findOne: jest.fn(),
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
    } as any;

    integrationServiceMock = {
      sendOverdueReminder: jest.fn().mockResolvedValue({ success: true }),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReminderService,
        {
          provide: getRepositoryToken(ActionItem),
          useValue: actionItemsRepositoryMock,
        },
        {
          provide: getRepositoryToken(ReminderHistory),
          useValue: reminderHistoryRepositoryMock,
        },
        {
          provide: IntegrationService,
          useValue: integrationServiceMock,
        },
      ],
    }).compile();

    reminderService = module.get<ReminderService>(ReminderService);
  });

  it('should skip reminders if anti-spam guard detects a notification sent in the last 24 hours', async () => {
    const mockOverdueItem = {
      id: 'item-uuid-1',
      task: 'Write documentation',
      assignee: 'alice@example.com',
      dueDate: new Date(Date.now() - 3600000), // 1 hour ago
      meeting: { title: 'Sprint Review' },
    };

    // Return our mock overdue item
    const mockQueryBuilder = actionItemsRepositoryMock.createQueryBuilder();
    (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue([mockOverdueItem]);

    // Mock that a successful reminder WAS sent recently
    (reminderHistoryRepositoryMock.findOne as jest.Mock).mockResolvedValue({
      id: 'history-uuid-1',
      actionItemId: 'item-uuid-1',
      status: 'SUCCESS',
      sentAt: new Date(),
    });

    const report = await reminderService.triggerOverdueCheck();

    expect(report.overdueCount).toBe(1);
    expect(report.skippedCount).toBe(1);
    expect(report.sentCount).toBe(0);
    expect(integrationServiceMock.sendOverdueReminder).not.toHaveBeenCalled();
  });

  it('should trigger webhook and log success if no recent notifications exist', async () => {
    const mockOverdueItem = {
      id: 'item-uuid-2',
      task: 'Fix database connection',
      assignee: 'bob@example.com',
      dueDate: new Date(Date.now() - 3600000), // 1 hour ago
      meeting: { title: 'Emergency Sync' },
    };

    const mockQueryBuilder = actionItemsRepositoryMock.createQueryBuilder();
    (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue([mockOverdueItem]);

    // Mock that NO successful reminder was sent recently
    (reminderHistoryRepositoryMock.findOne as jest.Mock).mockResolvedValue(null);

    const report = await reminderService.triggerOverdueCheck();

    expect(report.overdueCount).toBe(1);
    expect(report.sentCount).toBe(1);
    expect(report.skippedCount).toBe(0);
    expect(integrationServiceMock.sendOverdueReminder).toHaveBeenCalledWith(
      'Fix database connection',
      'bob@example.com',
      mockOverdueItem.dueDate,
      'Emergency Sync'
    );
    expect(reminderHistoryRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        actionItemId: 'item-uuid-2',
        status: 'SUCCESS',
      })
    );
  });
});

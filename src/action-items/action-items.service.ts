import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Not } from 'typeorm';
import { ActionItem } from './entities/action-item.entity';
import { Meeting } from '../meetings/entities/meeting.entity';
import { CreateActionItemDto } from './dto/create-action-item.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

@Injectable()
export class ActionItemsService {
  constructor(
    @InjectRepository(ActionItem)
    private readonly actionItemsRepository: Repository<ActionItem>,
    @InjectRepository(Meeting)
    private readonly meetingsRepository: Repository<Meeting>,
  ) {}

  async create(createActionItemDto: CreateActionItemDto, userId: string): Promise<ActionItem> {
    const { meetingId } = createActionItemDto;

    const meeting = await this.meetingsRepository.findOne({
      where: { id: meetingId, userId },
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting with ID ${meetingId} not found or you do not have permission.`);
    }

    const actionItem = this.actionItemsRepository.create({
      ...createActionItemDto,
      dueDate: new Date(createActionItemDto.dueDate),
    });

    return this.actionItemsRepository.save(actionItem);
  }

  async updateStatus(id: string, updateStatusDto: UpdateStatusDto, userId: string): Promise<ActionItem> {
    const actionItem = await this.actionItemsRepository.findOne({
      where: { id },
      relations: ['meeting'],
    });

    if (!actionItem || actionItem.meeting?.userId !== userId) {
      throw new NotFoundException(`Action Item with ID ${id} not found.`);
    }

    actionItem.status = updateStatusDto.status;
    return this.actionItemsRepository.save(actionItem);
  }

  async findAll(
    userId: string,
    filters: { status?: string; assignee?: string; meetingId?: string }
  ): Promise<ActionItem[]> {
    const queryBuilder = this.actionItemsRepository.createQueryBuilder('actionItem')
      .innerJoinAndSelect('actionItem.meeting', 'meeting')
      .where('meeting.userId = :userId', { userId });

    if (filters.status) {
      queryBuilder.andWhere('actionItem.status = :status', { status: filters.status });
    }

    if (filters.assignee) {
      queryBuilder.andWhere('actionItem.assignee = :assignee', { assignee: filters.assignee });
    }

    if (filters.meetingId) {
      queryBuilder.andWhere('actionItem.meetingId = :meetingId', { meetingId: filters.meetingId });
    }

    return queryBuilder.orderBy('actionItem.dueDate', 'ASC').getMany();
  }

  async findOverdue(userId: string): Promise<ActionItem[]> {
    const now = new Date();
    
    return this.actionItemsRepository.createQueryBuilder('actionItem')
      .innerJoinAndSelect('actionItem.meeting', 'meeting')
      .where('meeting.userId = :userId', { userId })
      .andWhere('actionItem.status != :completedStatus', { completedStatus: 'COMPLETED' })
      .andWhere('actionItem.dueDate < :now', { now })
      .orderBy('actionItem.dueDate', 'ASC')
      .getMany();
  }
}

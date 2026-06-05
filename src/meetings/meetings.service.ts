import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Meeting } from './entities/meeting.entity';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { ActionItem } from '../action-items/entities/action-item.entity';
import { AIService } from '../services/ai';

@Injectable()
export class MeetingsService {
  constructor(
    @InjectRepository(Meeting)
    private readonly meetingsRepository: Repository<Meeting>,
    @InjectRepository(ActionItem)
    private readonly actionItemsRepository: Repository<ActionItem>,
    private readonly aiService: AIService,
  ) {}

  async create(createMeetingDto: CreateMeetingDto, userId: string): Promise<Meeting> {
    const meeting = this.meetingsRepository.create({
      ...createMeetingDto,
      meetingDate: new Date(createMeetingDto.meetingDate),
      userId,
    });
    return this.meetingsRepository.save(meeting);
  }

  async findOne(id: string, userId: string): Promise<Meeting> {
    const meeting = await this.meetingsRepository.findOne({
      where: { id, userId },
      relations: ['actionItems'],
    });

    if (!meeting) {
      throw new NotFoundException(`Meeting with ID ${id} not found`);
    }

    return meeting;
  }

  async findAll(
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ meetings: Meeting[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit;

    const [meetings, total] = await this.meetingsRepository.findAndCount({
      where: { userId },
      order: { meetingDate: 'DESC' },
      take: limit,
      skip,
    });

    return {
      meetings,
      total,
      page,
      limit,
    };
  }

  async analyze(id: string, userId: string): Promise<Meeting> {
    const meeting = await this.findOne(id, userId);

    const aiResult = await this.aiService.analyzeTranscript(
      meeting.title,
      meeting.participants,
      meeting.transcript
    );

    meeting.summary = aiResult.summary;
    meeting.decisions = aiResult.decisions;
    meeting.followUps = aiResult.followUps;

    await this.meetingsRepository.save(meeting);

    await this.actionItemsRepository.delete({ meetingId: id });

    if (aiResult.actionItems && aiResult.actionItems.length > 0) {
      const actionItemsToSave = aiResult.actionItems.map((item) => {
        return this.actionItemsRepository.create({
          meetingId: meeting.id,
          task: item.task,
          assignee: item.assignee,
          dueDate: new Date(item.dueDate),
          citations: item.citations,
          status: 'PENDING',
        });
      });
      await this.actionItemsRepository.save(actionItemsToSave);
    }

    return this.findOne(id, userId);
  }
}

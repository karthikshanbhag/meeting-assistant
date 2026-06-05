import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MeetingsService } from './meetings.service';
import { MeetingsController } from './meetings.controller';
import { Meeting } from './entities/meeting.entity';
import { ActionItem } from '../action-items/entities/action-item.entity';
import { AuthModule } from '../auth/auth.module';
import { AIService } from '../services/ai';

@Module({
  imports: [
    TypeOrmModule.forFeature([Meeting, ActionItem]),
    AuthModule,
  ],
  controllers: [MeetingsController],
  providers: [MeetingsService, AIService],
  exports: [MeetingsService, TypeOrmModule],
})
export class MeetingsModule {}

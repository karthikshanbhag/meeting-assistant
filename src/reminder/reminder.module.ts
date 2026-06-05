import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReminderService } from './reminder.service';
import { IntegrationService } from './integration.service';
import { ReminderController } from './reminder.controller';
import { ActionItem } from '../action-items/entities/action-item.entity';
import { ReminderHistory } from './entities/reminder-history.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ActionItem, ReminderHistory]),
    AuthModule,
  ],
  controllers: [ReminderController],
  providers: [ReminderService, IntegrationService],
  exports: [ReminderService],
})
export class ReminderModule {}

import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { config } from './config';
import { TraceMiddleware } from './common/middleware/trace.middleware';
import { User } from './auth/entities/user.entity';
import { Meeting } from './meetings/entities/meeting.entity';
import { ActionItem } from './action-items/entities/action-item.entity';
import { ReminderHistory } from './reminder/entities/reminder-history.entity';
import { AuthModule } from './auth/auth.module';
import { MeetingsModule } from './meetings/meetings.module';
import { ActionItemsModule } from './action-items/action-items.module';
import { ReminderModule } from './reminder/reminder.module';
import { EvaluationModule } from './evaluation/evaluation.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: config.database.url,
      entities: [User, Meeting, ActionItem, ReminderHistory],
      synchronize: true, // Synchronizes schemas automatically for assessment ease
      ssl: config.database.url.includes('sslmode=') || config.database.url.includes('render.com') || config.nodeEnv === 'production'
        ? { rejectUnauthorized: false }
        : false,
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    MeetingsModule,
    ActionItemsModule,
    ReminderModule,
    EvaluationModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TraceMiddleware).forRoutes('*');
  }
}

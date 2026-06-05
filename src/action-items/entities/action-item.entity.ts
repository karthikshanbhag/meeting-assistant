import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { Meeting } from '../../meetings/entities/meeting.entity';
import { ReminderHistory } from '../../reminder/entities/reminder-history.entity';

@Entity('action_items')
export class ActionItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Meeting, (meeting) => meeting.actionItems, { onDelete: 'CASCADE' })
  meeting?: Meeting;

  @Column()
  meetingId!: string;

  @Column()
  task!: string;

  @Column()
  assignee!: string; // Assignee email

  @Column({ default: 'PENDING' }) // PENDING, IN_PROGRESS, COMPLETED
  status!: string;

  @Column()
  dueDate!: Date;

  @Column('jsonb') // Citations array: { timestamp: string }[]
  citations!: Array<{ timestamp: string }>;

  @OneToMany(() => ReminderHistory, (history) => history.actionItem)
  reminders?: ReminderHistory[];

  @CreateDateColumn()
  createdAt!: Date;
}

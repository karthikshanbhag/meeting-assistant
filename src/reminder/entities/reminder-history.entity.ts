import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { ActionItem } from '../../action-items/entities/action-item.entity';

@Entity('reminder_history')
export class ReminderHistory {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => ActionItem, (actionItem) => actionItem.reminders, { onDelete: 'CASCADE' })
  actionItem?: ActionItem;

  @Column()
  actionItemId!: string;

  @CreateDateColumn()
  sentAt!: Date;

  @Column() // SUCCESS, FAILED
  status!: string;

  @Column({ type: 'text', nullable: true })
  errorDetails?: string;
}

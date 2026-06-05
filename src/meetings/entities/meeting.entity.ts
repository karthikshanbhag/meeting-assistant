import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { ActionItem } from '../../action-items/entities/action-item.entity';

@Entity('meetings')
export class Meeting {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column('simple-array') // Simple string array for participant emails
  participants!: string[];

  @Column()
  meetingDate!: Date;

  @Column('jsonb') // Rich structure of transcripts: Array of { timestamp: string, speaker: string, text: string }
  transcript!: Array<{ timestamp: string; speaker: string; text: string }>;

  @ManyToOne(() => User, (user) => user.meetings, { onDelete: 'CASCADE' })
  user?: User;

  @Column()
  userId!: string;

  // AI Insights - all stored as JSONB with citations
  @Column('jsonb', { nullable: true })
  summary?: Array<{ text: string; citations: Array<{ timestamp: string }> }>;

  @Column('jsonb', { nullable: true })
  decisions?: Array<{ text: string; citations: Array<{ timestamp: string }> }>;

  @Column('jsonb', { nullable: true })
  followUps?: Array<{ text: string; citations: Array<{ timestamp: string }> }>;

  @OneToMany(() => ActionItem, (actionItem) => actionItem.meeting)
  actionItems?: ActionItem[];

  @CreateDateColumn()
  createdAt!: Date;
}

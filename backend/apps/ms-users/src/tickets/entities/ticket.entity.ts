import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  TicketPriority,
  TicketStatus,
} from '../constants/ticket.constants';
import { UserEntity } from '../../users/entities/user.entity';

@Entity({ name: 'tickets' })
export class TicketEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'ticket_number', unique: true, length: 20 })
  ticketNumber: string;

  @Column({ name: 'title', length: 160 })
  title: string;

  @Column({ name: 'description', type: 'text' })
  description: string;

  @Column({ name: 'type', type: 'varchar', length: 40 })
  type: string;

  @Column({
    name: 'incident_code',
    type: 'varchar',
    length: 60,
    nullable: true,
  })
  incident: string | null;

  @Column({ name: 'priority', type: 'varchar', length: 20 })
  priority: TicketPriority;

  @Column({ name: 'status', type: 'varchar', length: 20 })
  status: TicketStatus;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdByUser: UserEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assigned_to_user_id' })
  assignedToUser: UserEntity | null;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { QualityStatus } from '../constants/quality-status.constants';
import { BatchReferenceEntity } from './batch-reference.entity';

@Entity({ name: 'quality_activity_logs' })
export class QualityActivityLogEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => BatchReferenceEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'batch_reference_id' })
  batchReference: BatchReferenceEntity | null;

  @Column({ type: 'varchar', length: 100 })
  action: string;

  @Column({
    name: 'previous_status',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  previousStatus: QualityStatus | null;

  @Column({ name: 'new_status', type: 'varchar', length: 20, nullable: true })
  newStatus: QualityStatus | null;

  @Column({ name: 'performed_by', type: 'integer' })
  performedBy: number;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @Column({ type: 'jsonb', nullable: true })
  details: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { QualityDecision } from '../constants/quality-status.constants';
import { BatchReferenceEntity } from './batch-reference.entity';

@Entity({ name: 'quality_analyses' })
export class QualityAnalysisEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(
    () => BatchReferenceEntity,
    (batchReference) => batchReference.analyses,
  )
  @JoinColumn({ name: 'batch_reference_id' })
  batchReference: BatchReferenceEntity;

  @Column({ name: 'analyst_id', type: 'integer' })
  analystId: number;

  @Column({
    name: 'analysis_type',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  analysisType: string | null;

  @Column({ type: 'jsonb', nullable: true })
  results: Record<string, unknown> | null;

  @Column({ type: 'text', nullable: true })
  comments: string | null;

  @Column({ type: 'varchar', length: 20 })
  decision: QualityDecision;

  @CreateDateColumn({ name: 'analyzed_at' })
  analyzedAt: Date;
}

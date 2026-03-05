import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { QualityStatus } from '../constants/quality-status.constants';
import { QualityAnalysisEntity } from './quality-analysis.entity';

@Entity({ name: 'batch_references' })
export class BatchReferenceEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'batch_id', type: 'integer', unique: true })
  batchId: number;

  @Column({ name: 'batch_number', type: 'varchar', length: 50, unique: true })
  batchNumber: string;

  @Column({
    name: 'product_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  productName: string | null;

  @Column({
    name: 'product_type',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  productType: string | null;

  @Column({ name: 'quantity', type: 'integer', nullable: true })
  quantity: number | null;

  @Column({ name: 'unit', type: 'varchar', length: 30, nullable: true })
  unit: string | null;

  @Column({ name: 'expiration_date', type: 'timestamp', nullable: true })
  expirationDate: Date | null;

  @Column({ name: 'source_user_id', type: 'integer', nullable: true })
  sourceUserId: number | null;

  @CreateDateColumn({ name: 'received_at' })
  receivedAt: Date;

  @Column({ type: 'varchar', length: 20, default: QualityStatus.PENDING })
  status: QualityStatus;

  @Column({ name: 'assigned_to', type: 'integer', nullable: true })
  assignedTo: number | null;

  @Column({ name: 'assigned_at', type: 'timestamp', nullable: true })
  assignedAt: Date | null;

  @Column({ name: 'released_at', type: 'timestamp', nullable: true })
  releasedAt: Date | null;

  @Column({ name: 'inventory_notified_at', type: 'timestamp', nullable: true })
  inventoryNotifiedAt: Date | null;

  @OneToMany(() => QualityAnalysisEntity, (analysis) => analysis.batchReference)
  analyses: QualityAnalysisEntity[];
}

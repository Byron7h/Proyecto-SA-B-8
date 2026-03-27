import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TicketIncidentTypeEntity } from './ticket-incident-type.entity';

@Entity({ name: 'ticket_incident_type_priorities' })
export class TicketIncidentTypePriorityEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TicketIncidentTypeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'incident_type_id' })
  incidentType: TicketIncidentTypeEntity;

  @Column({ type: 'varchar', length: 20 })
  priority: string;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault: boolean;
}

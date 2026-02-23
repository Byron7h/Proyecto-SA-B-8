import { QualityStatus } from '../../constants/quality-status.constants';

export class CreateQualityLogDto {
  batchReferenceId?: number;
  action: string;
  previousStatus?: QualityStatus;
  newStatus?: QualityStatus;
  performedBy: number;
  comment?: string;
  details?: Record<string, unknown>;
}

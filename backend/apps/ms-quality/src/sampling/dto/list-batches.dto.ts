import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { QualityStatus } from '../../constants/quality-status.constants';

export class ListBatchesDto {
  @IsOptional()
  @IsEnum(QualityStatus)
  status?: QualityStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  assignedTo?: number;
}

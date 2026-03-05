import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { QualityStatus } from '../../constants/quality-status.constants';

export class ListQualityLogsDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  batchReferenceId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  performedBy?: number;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsEnum(QualityStatus)
  status?: QualityStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}

import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class NotifyBatchDto {
  @IsInt()
  @Min(1)
  batchId: number;

  @IsString()
  batchNumber: string;

  @IsOptional()
  @IsString()
  productName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  performedBy?: number;
}

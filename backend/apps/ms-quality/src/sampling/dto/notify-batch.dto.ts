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
  @IsString()
  productType?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsString()
  expirationDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  performedBy?: number;
}

import { IsString, IsNumber, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class PaymentItemDto {
  @IsString()
  name: string;

  @IsNumber()
  price: number;

  @IsNumber()
  quantity: number;
}

export class PaymentSessionDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentItemDto)
  items: PaymentItemDto[];

  @IsString()
  currency: string;

  @IsString()
  orderId: string;

  @IsOptional()
  @IsString()
  customerId?: string;
}

export class PaymentWebhookDto {
  @IsString()
  type: string;

  data: any;
}

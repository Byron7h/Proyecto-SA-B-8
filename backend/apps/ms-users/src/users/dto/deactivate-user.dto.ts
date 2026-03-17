import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { UsersRequestMetaDto } from './request-meta.dto';

export class UsersDeactivateUserDto {
  @IsInt()
  @Min(1)
  userId: number;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;

  @IsInt()
  @Min(1)
  performedByUserId: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => UsersRequestMetaDto)
  requestMeta?: UsersRequestMetaDto;
}

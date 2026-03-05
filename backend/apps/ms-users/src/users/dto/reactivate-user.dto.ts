import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min, ValidateNested } from 'class-validator';
import { UsersRequestMetaDto } from './request-meta.dto';

export class UsersReactivateUserDto {
  @IsInt()
  @Min(1)
  userId: number;

  @IsInt()
  @Min(1)
  performedByUserId: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => UsersRequestMetaDto)
  requestMeta?: UsersRequestMetaDto;
}

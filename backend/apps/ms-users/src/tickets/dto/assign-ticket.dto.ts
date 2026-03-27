import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { TicketsActorDto } from './actor.dto';
import { TicketsRequestMetaDto } from './request-meta.dto';

export class TicketsAssignDto {
  @Type(() => Number)
  @IsInt()
  ticketId: number;

  @Type(() => Number)
  @IsInt()
  assigneeUserId: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  comment: string;

  @ValidateNested()
  @Type(() => TicketsActorDto)
  currentUser: TicketsActorDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TicketsRequestMetaDto)
  requestMeta?: TicketsRequestMetaDto;
}

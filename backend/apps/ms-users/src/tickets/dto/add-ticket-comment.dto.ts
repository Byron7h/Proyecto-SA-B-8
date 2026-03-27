import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { TicketsActorDto } from './actor.dto';
import { TicketsRequestMetaDto } from './request-meta.dto';

export class TicketsAddCommentDto {
  @Type(() => Number)
  @IsInt()
  ticketId: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  comment: string;

  @ValidateNested()
  @Type(() => TicketsActorDto)
  currentUser: TicketsActorDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TicketsRequestMetaDto)
  requestMeta?: TicketsRequestMetaDto;
}

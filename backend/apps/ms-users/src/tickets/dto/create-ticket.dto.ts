import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { TicketsActorDto } from './actor.dto';
import { TicketsRequestMetaDto } from './request-meta.dto';

export class TicketsCreateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsNotEmpty()
  type: string;

  @IsString()
  @IsNotEmpty()
  incident: string;

  @ValidateNested()
  @Type(() => TicketsActorDto)
  currentUser: TicketsActorDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TicketsRequestMetaDto)
  requestMeta?: TicketsRequestMetaDto;
}

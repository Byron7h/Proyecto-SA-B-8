import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class SendEmailDto {
  @IsEmail()
  to: string;

  @IsOptional()
  @IsEmail()
  from?: string;

  @IsOptional()
  @IsString()
  templateKey?: string;

  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;

  @ValidateIf((dto: SendEmailDto) => !dto.templateKey)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  subject: string;

  @ValidateIf((dto: SendEmailDto) => !dto.templateKey)
  @IsString()
  @MinLength(1)
  text: string;

  @ValidateIf((dto: SendEmailDto) => !dto.templateKey)
  @IsString()
  @MinLength(1)
  html: string;
}

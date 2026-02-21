import { IsEmail } from 'class-validator';

export class ResendPasswordSetupDto {
  @IsEmail()
  email: string;
}

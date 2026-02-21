import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { SetInitialPasswordDto } from './dto/set-initial-password.dto';
import { LoginDto } from './dto/login.dto';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { ValidateTokenDto } from './dto/validate-token.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { ResendPasswordSetupDto } from './dto/resend-password-setup.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern('users.auth.create.employee')
  createEmployee(
    @Payload() payload: CreateEmployeeDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.createEmployee(payload);
  }

  @MessagePattern('users.auth.create.client')
  async createClient(
    @Payload() payload: CreateClientDto,
  ): Promise<Record<string, unknown>> {
    const authService = this.authService as {
      createClient: (data: CreateClientDto) => Promise<Record<string, unknown>>;
    };

    return authService.createClient(payload);
  }

  @MessagePattern('users.auth.login')
  login(@Payload() payload: LoginDto): Promise<Record<string, unknown>> {
    return this.authService.login(payload);
  }

  @MessagePattern('users.auth.verify.email')
  verifyEmail(
    @Payload() payload: VerifyEmailDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.verifyEmail(payload);
  }

  @MessagePattern('users.auth.resend.verification')
  resendVerification(
    @Payload() payload: ResendVerificationDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.resendVerification(payload);
  }

  @MessagePattern('users.auth.resend.password.setup')
  resendPasswordSetup(
    @Payload() payload: ResendPasswordSetupDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.resendPasswordSetup(payload);
  }

  @MessagePattern('users.auth.forgot.password')
  forgotPassword(
    @Payload() payload: ForgotPasswordDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.forgotPassword(payload);
  }

  @MessagePattern('users.auth.reset.password')
  resetPassword(
    @Payload() payload: ResetPasswordDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.resetPassword(payload);
  }

  @MessagePattern('users.auth.set.initial.password')
  async setInitialPassword(
    @Payload() payload: SetInitialPasswordDto,
  ): Promise<Record<string, unknown>> {
    const authService = this.authService as {
      setInitialPassword: (
        data: SetInitialPasswordDto,
      ) => Promise<Record<string, unknown>>;
    };

    return authService.setInitialPassword(payload);
  }

  @MessagePattern('users.validate.token')
  validateToken(
    @Payload() payload: ValidateTokenDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.validateToken(payload.token);
  }
}

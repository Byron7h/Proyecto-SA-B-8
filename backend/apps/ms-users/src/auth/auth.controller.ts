import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ConfirmEmailDto } from './dto/confirm-email.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterEmployeeDto } from './dto/register-employee.dto';
import { ValidateTokenDto } from './dto/validate-token.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern('users.create.employee')
  @MessagePattern('users.auth.register-employee')
  registerEmployee(
    @Payload() payload: RegisterEmployeeDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.registerEmployee(payload);
  }

  @MessagePattern('users.login')
  @MessagePattern('users.auth.login')
  login(@Payload() payload: LoginDto): Promise<Record<string, unknown>> {
    return this.authService.login(payload);
  }

  @MessagePattern('users.verify.email')
  @MessagePattern('users.auth.confirm-email')
  confirmEmail(
    @Payload() payload: ConfirmEmailDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.confirmEmail(payload);
  }

  @MessagePattern('users.validate.token')
  validateToken(
    @Payload() payload: ValidateTokenDto,
  ): Promise<Record<string, unknown>> {
    return this.authService.validateToken(payload.token);
  }
}
